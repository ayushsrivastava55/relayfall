;; =====================================================================
;; RelayFall USDCx Token - Devnet SIP-010 (MVP)
;; =====================================================================
;; NOTE: This is a devnet-only token used for local testing.
;; It implements the SIP-010 trait and allows the owner to mint/burn.
;; =====================================================================

(define-constant ERR_UNAUTHORIZED u100)

(define-data-var owner principal tx-sender)

(define-fungible-token usdcx)

(define-public (set-owner (new-owner principal))
  (begin
    (asserts! (is-eq tx-sender (var-get owner)) (err ERR_UNAUTHORIZED))
    (var-set owner new-owner)
    (ok true)
  )
)

(define-public (mint (amount uint) (recipient principal))
  (begin
    (asserts! (is-eq tx-sender (var-get owner)) (err ERR_UNAUTHORIZED))
    (ft-mint? usdcx amount recipient)
  )
)

(define-public (burn (amount uint) (token-owner principal))
  (begin
    (asserts! (is-eq tx-sender (var-get owner)) (err ERR_UNAUTHORIZED))
    (ft-burn? usdcx amount token-owner)
  )
)

;; SIP-010: transfer
(define-public (transfer
    (amount uint)
    (sender principal)
    (recipient principal)
    (memo (optional (buff 34)))
  )
  (begin
    memo
    (asserts! (is-eq tx-sender sender) (err ERR_UNAUTHORIZED))
    (ft-transfer? usdcx amount sender recipient)
  )
)

;; SIP-010: transfer-from?
(define-public (transfer-from?
    (amount uint)
    (token-owner principal)
    (sender principal)
    (recipient principal)
    (memo (optional (buff 34)))
  )
  (begin
    memo
    (asserts! (is-eq tx-sender sender) (err ERR_UNAUTHORIZED))
    (asserts! (is-eq token-owner sender) (err ERR_UNAUTHORIZED))
    (ft-transfer? usdcx amount token-owner recipient)
  )
)

;; SIP-010: metadata
(define-read-only (get-name)
  (ok "USDCx")
)

(define-read-only (get-symbol)
  (ok "USDCx")
)

(define-read-only (get-decimals)
  (ok u6)
)

(define-read-only (get-balance (who principal))
  (ok (ft-get-balance usdcx who))
)

(define-read-only (get-total-supply)
  (ok (ft-get-supply usdcx))
)

(define-read-only (get-token-uri)
  (ok none)
)
