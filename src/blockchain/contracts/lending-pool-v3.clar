;; =====================================================================
;; RelayFall Lending Pool - Clarity Smart Contract (V2 - Clean MVP)
;; =====================================================================
;; Minimal, compiling lending pool for USDCx on Stacks testnet.
;; Focus: correctness + safety over feature completeness.
;;
;; Notable constraints (MVP):
;; - Single position per user (supply + borrow in one position)
;; - Static price oracle (hardcoded prices)
;; - No real liquidation (disabled)
;; - No interest accrual (earned interest = 0)
;; =====================================================================

;; SIP-010 fungible token trait (USDCx conforms)
(define-trait sip-010-trait
  (
    (transfer (uint principal principal (optional (buff 34))) (response bool uint))
    (transfer-from? (uint principal principal principal (optional (buff 34))) (response bool uint))
    (get-name () (response (string-ascii 32) uint))
    (get-symbol () (response (string-ascii 10) uint))
    (get-decimals () (response uint uint))
    (get-balance (principal) (response uint uint))
    (get-total-supply () (response uint uint))
    (get-token-uri () (response (optional (string-utf8 256)) uint))
  )
)

;; =====================================================================
;; Constants
;; =====================================================================

(define-constant ERR_UNAUTHORIZED u100)
(define-constant ERR_INSUFFICIENT_FUNDS u101)
(define-constant ERR_INVALID_AMOUNT u102)
(define-constant ERR_POSITION_NOT_FOUND u103)
(define-constant ERR_NOT_OWNER u104)
(define-constant ERR_INSUFFICIENT_LIQUIDITY u105)
(define-constant ERR_ZERO_COLLATERAL u106)
(define-constant ERR_MAX_UTILIZATION u107)
(define-constant ERR_PAUSED u108)
(define-constant ERR_POSITION_EXISTS u109)
(define-constant ERR_NOT_IMPLEMENTED u110)
(define-constant ERR_TOKEN_CALL u111)

(define-constant BPS u10000)
(define-constant PRICE_SCALE u1000000)   ;; 1e6 (USD micro-units)
(define-constant HF_SCALE u1000000)
(define-constant MAX_UTILIZATION_BPS u8000) ;; 80%

;; LTV ratios (basis points)
(define-constant LTV_BTC u7500)
(define-constant LTV_ETH u8000)
(define-constant LTV_SOL u7000)
(define-constant LTV_STX u6500)

;; Static rates (basis points)
(define-constant SUPPLY_APY_BPS u350)   ;; 3.5%
(define-constant BORROW_APR_BPS u500)   ;; 5.0%

;; =====================================================================
;; Storage
;; =====================================================================

(define-data-var global-state
  (tuple
    (total-supplied uint)
    (total-borrowed uint)
    (owner principal)
    (paused bool)
  )
  (tuple
    (total-supplied u0)
    (total-borrowed u0)
    (owner tx-sender)
    (paused false)
  )
)

(define-data-var next-position-id uint u1)

(define-map positions
  (tuple (position-id uint))
  (tuple
    (owner principal)
    (supplied-amount uint)
    (supplied-at uint)
    (collateral-amount uint)
    (collateral-symbol (string-ascii 8))
    (borrowed-amount uint)
    (health-factor uint)
  )
)

(define-map user-positions
  (tuple (user principal))
  (tuple (position-id uint))
)

;; =====================================================================
;; Public Admin Functions
;; =====================================================================

(define-public (set-owner (new-owner principal))
  (let ((state (var-get global-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    (var-set global-state (merge state (tuple (owner new-owner))))
    (ok true)
  )
)

(define-public (toggle-paused (new-paused bool))
  (let ((state (var-get global-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    (var-set global-state (merge state (tuple (paused new-paused))))
    (ok true)
  )
)

;; =====================================================================
;; Supply Functions
;; =====================================================================

(define-public (supply-usdcx (amount uint) (usdcx <sip-010-trait>))
  (let (
        (caller tx-sender)
        (state (var-get global-state))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))
    (let ((balance (unwrap! (contract-call? usdcx get-balance caller) (err ERR_TOKEN_CALL))))
      (asserts! (>= balance amount) (err ERR_INSUFFICIENT_FUNDS))
    )

    ;; Transfer USDCx from caller to pool
    (try! (contract-call? usdcx transfer amount caller (as-contract tx-sender) none))

    ;; Update pool state
    (var-set global-state (merge state (tuple (total-supplied (+ (get total-supplied state) amount)))))

    ;; Create or update position
    (create-or-update-supply-position caller amount)

    (ok true)
  )
)

(define-public (withdraw-supply (amount uint) (usdcx <sip-010-trait>))
  (let (
        (caller tx-sender)
        (state (var-get global-state))
        (pos-id-tuple (unwrap! (map-get? user-positions (tuple (user caller))) (err ERR_POSITION_NOT_FOUND)))
        (position-id (get position-id pos-id-tuple))
        (position (unwrap! (map-get? positions (tuple (position-id position-id))) (err ERR_POSITION_NOT_FOUND)))
        (supplied (get supplied-amount position))
        (earned (calculate-earned-interest position))
        (total-available (+ supplied earned))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (is-eq caller (get owner position)) (err ERR_NOT_OWNER))
    (asserts! (>= total-available amount) (err ERR_INSUFFICIENT_FUNDS))

    (let ((available-liquidity (get-available-liquidity state)))
      (asserts! (>= available-liquidity amount) (err ERR_INSUFFICIENT_LIQUIDITY))
    )

    ;; Transfer USDCx from pool to caller
    (try! (as-contract (contract-call? usdcx transfer amount tx-sender caller none)))

    ;; Update pool state
    (var-set global-state (merge state (tuple (total-supplied (- (get total-supplied state) amount)))))

    ;; Update or delete position
    (let (
          (principal-to-withdraw (if (> amount supplied) supplied amount))
          (new-supplied (- supplied principal-to-withdraw))
         )
      (if (and (is-eq new-supplied u0) (is-eq (get borrowed-amount position) u0))
        (begin
          (map-delete positions (tuple (position-id position-id)))
          (map-delete user-positions (tuple (user caller)))
          (ok amount)
        )
        (begin
          (map-set positions (tuple (position-id position-id))
            (merge position (tuple (supplied-amount new-supplied)))
          )
          (ok amount)
        )
      )
    )
  )
)

;; =====================================================================
;; Borrow Functions
;; =====================================================================

(define-public (borrow-usdcx
    (collateral-amount uint)
    (collateral-symbol (string-ascii 8))
    (borrow-amount uint)
    (usdcx <sip-010-trait>)
  )
  (let (
        (caller tx-sender)
        (state (var-get global-state))
        (max-borrow (calculate-max-borrow collateral-amount collateral-symbol))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> collateral-amount u0) (err ERR_ZERO_COLLATERAL))
    (asserts! (> borrow-amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (>= max-borrow borrow-amount) (err ERR_INSUFFICIENT_FUNDS))

    (let ((available-liquidity (get-available-liquidity state)))
      (asserts! (>= available-liquidity borrow-amount) (err ERR_INSUFFICIENT_LIQUIDITY))
    )

    (let ((new-total-borrowed (+ (get total-borrowed state) borrow-amount)))
      (asserts! (is-utilization-ok (get total-supplied state) new-total-borrowed) (err ERR_MAX_UTILIZATION))

      ;; If the user already has a borrow, disallow (single position per user)
      (let ((existing (map-get? user-positions (tuple (user caller)))))
        (if (is-some existing)
          (let (
                (position-id (get position-id (unwrap-panic existing)))
                (position (unwrap! (map-get? positions (tuple (position-id position-id))) (err ERR_POSITION_NOT_FOUND)))
               )
            (asserts! (is-eq (get borrowed-amount position) u0) (err ERR_POSITION_EXISTS))

            ;; Transfer USDCx to caller
            (try! (as-contract (contract-call? usdcx transfer borrow-amount tx-sender caller none)))

            ;; Update pool state
            (var-set global-state (merge state (tuple (total-borrowed new-total-borrowed))))

            ;; Update existing position with borrow data
            (map-set positions (tuple (position-id position-id))
              (merge position (tuple
                (collateral-amount collateral-amount)
                (collateral-symbol collateral-symbol)
                (borrowed-amount borrow-amount)
                (health-factor (calculate-health-factor collateral-amount collateral-symbol borrow-amount))
              ))
            )

            (ok position-id)
          )
          ;; Create new position
          (let (
                (position-id (var-get next-position-id))
                (position (tuple
                  (owner caller)
                  (supplied-amount u0)
                  (supplied-at u0)
                  (collateral-amount collateral-amount)
                  (collateral-symbol collateral-symbol)
                  (borrowed-amount borrow-amount)
                  (health-factor (calculate-health-factor collateral-amount collateral-symbol borrow-amount))
                ))
               )
            ;; Transfer USDCx to caller
            (try! (as-contract (contract-call? usdcx transfer borrow-amount tx-sender caller none)))

            ;; Update pool state
            (var-set global-state (merge state (tuple (total-borrowed new-total-borrowed))))

            (map-set positions (tuple (position-id position-id)) position)
            (map-set user-positions (tuple (user caller)) (tuple (position-id position-id)))
            (var-set next-position-id (+ position-id u1))
            (ok position-id)
          )
        )
      )
    )
  )
)

(define-public (repay-usdcx (repay-amount uint) (usdcx <sip-010-trait>))
  (let (
        (caller tx-sender)
        (state (var-get global-state))
        (pos-id-tuple (unwrap! (map-get? user-positions (tuple (user caller))) (err ERR_POSITION_NOT_FOUND)))
        (position-id (get position-id pos-id-tuple))
        (position (unwrap! (map-get? positions (tuple (position-id position-id))) (err ERR_POSITION_NOT_FOUND)))
        (borrowed (get borrowed-amount position))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> repay-amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (<= repay-amount borrowed) (err ERR_INSUFFICIENT_FUNDS))

    ;; Transfer USDCx from caller to pool
    (try! (contract-call? usdcx transfer repay-amount caller (as-contract tx-sender) none))

    ;; Update pool state
    (var-set global-state (merge state (tuple (total-borrowed (- (get total-borrowed state) repay-amount)))))

    ;; Update or delete position
    (let ((new-borrowed (- borrowed repay-amount)))
      (if (and (is-eq new-borrowed u0) (is-eq (get supplied-amount position) u0))
        (begin
          (map-delete positions (tuple (position-id position-id)))
          (map-delete user-positions (tuple (user caller)))
          (ok true)
        )
        (begin
          (map-set positions (tuple (position-id position-id))
            (merge position (tuple
              (borrowed-amount new-borrowed)
              (health-factor (if (is-eq new-borrowed u0)
                u0
                (calculate-health-factor (get collateral-amount position) (get collateral-symbol position) new-borrowed)
              ))
            ))
          )
          (ok true)
        )
      )
    )
  )
)

;; Liquidation is intentionally disabled in MVP.
(define-public (liquidate-position)
  (err ERR_NOT_IMPLEMENTED)
)

;; =====================================================================
;; Read-Only Functions
;; =====================================================================

(define-read-only (get-user-position (user principal))
  (let ((pos-id-tuple (map-get? user-positions (tuple (user user)))))
    (if (is-none pos-id-tuple)
      (ok none)
      (let (
            (position-id (get position-id (unwrap-panic pos-id-tuple)))
            (position (map-get? positions (tuple (position-id position-id))))
           )
        (ok position)
      )
    )
  )
)

(define-read-only (get-user-position-with-id (user principal))
  (let ((pos-id-tuple (map-get? user-positions (tuple (user user)))))
    (if (is-none pos-id-tuple)
      (ok none)
      (let (
            (position-id (get position-id (unwrap-panic pos-id-tuple)))
            (position (unwrap-panic (map-get? positions (tuple (position-id position-id)))))
           )
        (ok (some (merge position (tuple (position-id position-id)))))
      )
    )
  )
)

(define-read-only (get-position-by-id (position-id uint))
  (ok (map-get? positions (tuple (position-id position-id))))
)

(define-read-only (get-pool-stats)
  (let (
        (state (var-get global-state))
        (utilization (if (is-eq (get total-supplied state) u0)
          u0
          (/ (* (get total-borrowed state) BPS) (get total-supplied state))
        ))
       )
    (ok (tuple
      (total-supplied (get total-supplied state))
      (total-borrowed (get total-borrowed state))
      (utilization-bps utilization)
      (supply-apy-bps SUPPLY_APY_BPS)
      (borrow-apr-bps BORROW_APR_BPS)
      (paused (get paused state))
    ))
  )
)

(define-read-only (is-paused)
  (ok (get paused (var-get global-state)))
)

(define-read-only (get-owner)
  (ok (get owner (var-get global-state)))
)

(define-read-only (get-asset-price (symbol (string-ascii 8)))
  (ok (get-price symbol))
)

(define-read-only (get-asset-ltv (symbol (string-ascii 8)))
  (ok (get-ltv symbol))
)

(define-read-only (get-max-borrow
    (collateral-amount uint)
    (collateral-symbol (string-ascii 8))
  )
  (ok (calculate-max-borrow collateral-amount collateral-symbol))
)

(define-read-only (get-health-factor
    (collateral-amount uint)
    (collateral-symbol (string-ascii 8))
    (borrow-amount uint)
  )
  (ok (calculate-health-factor collateral-amount collateral-symbol borrow-amount))
)

;; =====================================================================
;; Private Helpers
;; =====================================================================

(define-private (create-or-update-supply-position (user principal) (amount uint))
  (let ((existing (map-get? user-positions (tuple (user user)))))
    (if (is-none existing)
      (let (
            (position-id (var-get next-position-id))
            (position (tuple
              (owner user)
              (supplied-amount amount)
              (supplied-at block-height)
              (collateral-amount u0)
              (collateral-symbol "        ")
              (borrowed-amount u0)
              (health-factor u0)
            ))
           )
        (map-set positions (tuple (position-id position-id)) position)
        (map-set user-positions (tuple (user user)) (tuple (position-id position-id)))
        (var-set next-position-id (+ position-id u1))
        position-id
      )
      (let (
            (position-id (get position-id (unwrap-panic existing)))
            (position (unwrap-panic (map-get? positions (tuple (position-id position-id)))))
           )
        (map-set positions (tuple (position-id position-id))
          (merge position (tuple
            (supplied-amount (+ (get supplied-amount position) amount))
          ))
        )
        position-id
      )
    )
  )
)

(define-private (calculate-earned-interest
    (position (tuple
      (owner principal)
      (supplied-amount uint)
      (supplied-at uint)
      (collateral-amount uint)
      (collateral-symbol (string-ascii 8))
      (borrowed-amount uint)
      (health-factor uint)
    ))
  )
  (begin
    position
    u0
  )
)

(define-private (get-available-liquidity
    (state (tuple (total-supplied uint) (total-borrowed uint) (owner principal) (paused bool)))
  )
  (if (>= (get total-supplied state) (get total-borrowed state))
    (- (get total-supplied state) (get total-borrowed state))
    u0
  )
)

(define-private (is-utilization-ok (total-supplied uint) (new-total-borrowed uint))
  (if (is-eq total-supplied u0)
    false
    (<= (/ (* new-total-borrowed BPS) total-supplied) MAX_UTILIZATION_BPS)
  )
)

(define-private (calculate-max-borrow (collateral-amount uint) (collateral-symbol (string-ascii 8)))
  (let (
        (price (get-price collateral-symbol))
        (ltv (get-ltv collateral-symbol))
       )
    (if (or (is-eq price u0) (is-eq ltv u0))
      u0
      (/ (* collateral-amount price ltv) (* PRICE_SCALE BPS))
    )
  )
)

(define-private (calculate-health-factor
    (collateral-amount uint)
    (collateral-symbol (string-ascii 8))
    (borrow-amount uint)
  )
  (if (is-eq borrow-amount u0)
    u0
    (/ (* (calculate-max-borrow collateral-amount collateral-symbol) HF_SCALE) borrow-amount)
  )
)

(define-private (get-price (symbol (string-ascii 8)))
  (if (is-eq symbol "BTC     ")
    u97500000000  ;; $97,500
    (if (is-eq symbol "ETH     ")
      u3200000000   ;; $3,200
      (if (is-eq symbol "SOL     ")
        u185000000    ;; $185
        (if (is-eq symbol "STX     ")
          u1850000      ;; $1.85
          u0
        )
      )
    )
  )
)

(define-private (get-ltv (symbol (string-ascii 8)))
  (if (is-eq symbol "BTC     ")
    LTV_BTC
    (if (is-eq symbol "ETH     ")
      LTV_ETH
      (if (is-eq symbol "SOL     ")
        LTV_SOL
        (if (is-eq symbol "STX     ")
          LTV_STX
          u0
        )
      )
    )
  )
)
