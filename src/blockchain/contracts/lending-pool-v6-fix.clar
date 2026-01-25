;; =====================================================================
;; FIXED VERSION: withdraw-stx-collateral
;; This version updates BOTH the collateral-balances map AND the positions map
;; =====================================================================

(define-public (withdraw-stx-collateral (amount uint))
  (let (
        (caller tx-sender)
        (state (var-get pool-state))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))

    ;; Get existing collateral from collateral-balances map
    (let ((existing (unwrap!
            (map-get? collateral-balances { user: caller, symbol: "STX     " })
            (err ERR_POSITION_NOT_FOUND)
          )))
      (asserts! (>= (get amount existing) amount) (err ERR_INSUFFICIENT_FUNDS))

      ;; Check if user has a position and update it
      (let ((user-pos (map-get? user-position-ids { user: caller })))
        (if (is-some user-pos)
          (let (
                (position-id (get position-id (unwrap-panic user-pos)))
                (position (unwrap! (map-get? positions { position-id: position-id }) (err ERR_POSITION_NOT_FOUND)))
                ;; Use position's collateral-amount, not collateral-balances amount
                (new-collateral-amount (- (get collateral-amount position) amount))
               )
            ;; If user has borrowed, check health factor after withdrawal
            (if (> (get borrowed-amount position) u0)
              (let (
                    (new-health-factor (calculate-health-factor-internal
                      new-collateral-amount
                      "STX     "
                      (get borrowed-amount position)
                    ))
                   )
                ;; Health factor must stay above 1.0 (HF_SCALE)
                (asserts! (>= new-health-factor HF_SCALE) (err ERR_UNHEALTHY_POSITION))

                ;; UPDATE POSITION COLLATERAL AMOUNT (THIS WAS MISSING!)
                (map-set positions { position-id: position-id }
                  (merge position {
                    collateral-amount: new-collateral-amount
                  })
                )
              )
              ;; No borrows, but still update position collateral
              (map-set positions { position-id: position-id }
                (merge position {
                  collateral-amount: new-collateral-amount
                })
              )
            )
          )
          ;; No position exists, just update collateral balance
          true
        )
      )

      ;; Transfer STX back to caller
      (try! (as-contract (stx-transfer? amount tx-sender caller)))

      ;; Update collateral balance
      (if (is-eq (get amount existing) amount)
        (map-delete collateral-balances { user: caller, symbol: "STX     " })
        (map-set collateral-balances
          { user: caller, symbol: "STX     " }
          (merge existing { amount: (- (get amount existing) amount) })
        )
      )

      (ok amount)
    )
  )
)
