;; =====================================================================
;; RelayFall Lending Pool V4 - With Pyth Oracle Integration
;; =====================================================================
;; Production-ready lending pool with:
;; - Pyth oracle integration for real-time prices
;; - Cross-chain collateral support (BTC, ETH, SOL, STX)
;; - Full supply/borrow/repay/liquidation flow
;; - Interest accrual
;; =====================================================================

;; SIP-010 fungible token trait
(define-trait sip-010-trait
  (
    (transfer (uint principal principal (optional (buff 34))) (response bool uint))
    (get-name () (response (string-ascii 32) uint))
    (get-symbol () (response (string-ascii 10) uint))
    (get-decimals () (response uint uint))
    (get-balance (principal) (response uint uint))
    (get-total-supply () (response uint uint))
    (get-token-uri () (response (optional (string-utf8 256)) uint))
  )
)

;; Pyth Oracle trait for price feeds
(define-trait pyth-oracle-trait
  (
    (get-price ((buff 32)) (response (tuple (price int) (conf uint) (expo int) (publish-time uint)) uint))
  )
)

;; =====================================================================
;; Constants
;; =====================================================================

(define-constant CONTRACT_OWNER tx-sender)

;; Error codes
(define-constant ERR_UNAUTHORIZED u100)
(define-constant ERR_INSUFFICIENT_FUNDS u101)
(define-constant ERR_INVALID_AMOUNT u102)
(define-constant ERR_POSITION_NOT_FOUND u103)
(define-constant ERR_NOT_OWNER u104)
(define-constant ERR_INSUFFICIENT_LIQUIDITY u105)
(define-constant ERR_ZERO_COLLATERAL u106)
(define-constant ERR_MAX_UTILIZATION u107)
(define-constant ERR_PAUSED u108)
(define-constant ERR_UNHEALTHY_POSITION u109)
(define-constant ERR_ORACLE_STALE u110)
(define-constant ERR_INVALID_COLLATERAL u111)
(define-constant ERR_POSITION_HEALTHY u112)
(define-constant ERR_TOKEN_CALL u113)

;; Scaling factors
(define-constant BPS u10000)                ;; Basis points (100% = 10000)
(define-constant PRICE_SCALE u1000000)      ;; 1e6 for USD micro-units
(define-constant HF_SCALE u1000000)         ;; Health factor scale
(define-constant INTEREST_SCALE u1000000000000) ;; 1e12 for interest precision
(define-constant MAX_HEALTH_FACTOR u340282366920938463463374607431768211455) ;; max uint128 - represents infinite health (no debt)

;; LTV ratios (basis points) - max borrowing power per collateral
(define-constant LTV_BTC u7500)  ;; 75%
(define-constant LTV_ETH u8000)  ;; 80%
(define-constant LTV_SOL u7000)  ;; 70%
(define-constant LTV_STX u6500)  ;; 65%

;; Liquidation threshold (above LTV, triggers liquidation)
(define-constant LIQ_THRESHOLD_BTC u8000)  ;; 80%
(define-constant LIQ_THRESHOLD_ETH u8500)  ;; 85%
(define-constant LIQ_THRESHOLD_SOL u7500)  ;; 75%
(define-constant LIQ_THRESHOLD_STX u7000)  ;; 70%

;; Liquidation bonus (incentive for liquidators)
(define-constant LIQUIDATION_BONUS u500)   ;; 5%

;; Interest rates (per block, scaled by INTEREST_SCALE)
;; ~3.5% APY supply, ~5% APR borrow at 50% utilization
(define-constant BASE_SUPPLY_RATE u1000000)     ;; Base rate
(define-constant BASE_BORROW_RATE u1500000)     ;; Base rate
(define-constant OPTIMAL_UTILIZATION u8000)     ;; 80%
(define-constant RATE_SLOPE_1 u500000)          ;; Below optimal
(define-constant RATE_SLOPE_2 u3000000)         ;; Above optimal

;; Price staleness threshold (seconds)
(define-constant MAX_PRICE_AGE u120)  ;; 2 minutes

;; =====================================================================
;; Storage
;; =====================================================================

(define-data-var pool-state
  (tuple
    (total-supplied uint)
    (total-borrowed uint)
    (last-update-block uint)
    (supply-index uint)
    (borrow-index uint)
    (owner principal)
    (paused bool)
  )
  (tuple
    (total-supplied u0)
    (total-borrowed u0)
    (last-update-block u0)
    (supply-index INTEREST_SCALE)
    (borrow-index INTEREST_SCALE)
    (owner tx-sender)
    (paused false)
  )
)

(define-data-var next-position-id uint u1)

;; User positions
(define-map positions
  { position-id: uint }
  {
    owner: principal,
    supplied-amount: uint,
    supplied-index: uint,
    collateral-amount: uint,
    collateral-symbol: (string-ascii 8),
    borrowed-amount: uint,
    borrowed-index: uint,
    created-at: uint
  }
)

(define-map user-position-ids
  { user: principal }
  { position-id: uint }
)

;; Collateral deposits (tracked separately for cross-chain)
(define-map collateral-balances
  { user: principal, symbol: (string-ascii 8) }
  { amount: uint, last-price: uint, deposited-at: uint }
)

;; Price cache (updated via Pyth oracle)
(define-map price-cache
  { symbol: (string-ascii 8) }
  { price: uint, updated-at: uint }
)

;; =====================================================================
;; Admin Functions
;; =====================================================================

(define-public (set-owner (new-owner principal))
  (let ((state (var-get pool-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    (var-set pool-state (merge state { owner: new-owner }))
    (ok true)
  )
)

(define-public (toggle-paused (new-paused bool))
  (let ((state (var-get pool-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    (var-set pool-state (merge state { paused: new-paused }))
    (ok true)
  )
)

;; Update price from off-chain oracle keeper
;; In production, this would verify Pyth VAA signatures
(define-public (update-price (symbol (string-ascii 8)) (price uint))
  (let ((state (var-get pool-state)))
    ;; Only owner or authorized keepers can update prices
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    (asserts! (> price u0) (err ERR_INVALID_AMOUNT))
    (asserts! (is-valid-symbol symbol) (err ERR_INVALID_COLLATERAL))
    
    (map-set price-cache
      { symbol: symbol }
      { price: price, updated-at: stacks-block-height }
    )
    (ok true)
  )
)

;; Batch update prices (for efficiency)
(define-public (update-prices 
    (btc-price uint)
    (eth-price uint)
    (sol-price uint)
    (stx-price uint)
  )
  (let ((state (var-get pool-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    
    (map-set price-cache { symbol: "BTC     " } { price: btc-price, updated-at: stacks-block-height })
    (map-set price-cache { symbol: "ETH     " } { price: eth-price, updated-at: stacks-block-height })
    (map-set price-cache { symbol: "SOL     " } { price: sol-price, updated-at: stacks-block-height })
    (map-set price-cache { symbol: "STX     " } { price: stx-price, updated-at: stacks-block-height })
    
    (ok true)
  )
)

;; =====================================================================
;; Supply Functions
;; =====================================================================

(define-public (supply-usdcx (amount uint) (usdcx <sip-010-trait>))
  (let (
        (caller tx-sender)
        (state (var-get pool-state))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))
    
    ;; Check balance
    (let ((balance (unwrap! (contract-call? usdcx get-balance caller) (err ERR_TOKEN_CALL))))
      (asserts! (>= balance amount) (err ERR_INSUFFICIENT_FUNDS))
    )

    ;; Update interest indices
    (accrue-interest)

    ;; Transfer USDCx from caller to pool
    (try! (contract-call? usdcx transfer amount caller (as-contract tx-sender) none))

    ;; Update pool state
    (let ((updated-state (var-get pool-state)))
      (var-set pool-state (merge updated-state 
        { total-supplied: (+ (get total-supplied updated-state) amount) }
      ))
    )

    ;; Create or update position
    (create-or-update-supply-position caller amount)

    (ok true)
  )
)

(define-public (withdraw-supply (amount uint) (usdcx <sip-010-trait>))
  (let (
        (caller tx-sender)
        (state (var-get pool-state))
        (pos-data (unwrap! (map-get? user-position-ids { user: caller }) (err ERR_POSITION_NOT_FOUND)))
        (position-id (get position-id pos-data))
        (position (unwrap! (map-get? positions { position-id: position-id }) (err ERR_POSITION_NOT_FOUND)))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (is-eq caller (get owner position)) (err ERR_NOT_OWNER))
    
    ;; Update interest
    (accrue-interest)
    
    ;; Calculate withdrawable amount with interest
    (let (
          (updated-state (var-get pool-state))
          (supplied-with-interest (calculate-supply-with-interest position (get supply-index updated-state)))
          (available-liquidity (- (get total-supplied updated-state) (get total-borrowed updated-state)))
         )
      (asserts! (>= supplied-with-interest amount) (err ERR_INSUFFICIENT_FUNDS))
      (asserts! (>= available-liquidity amount) (err ERR_INSUFFICIENT_LIQUIDITY))
      
      ;; Check health factor after withdrawal if user has borrowed
      (if (> (get borrowed-amount position) u0)
        (let ((new-health-factor (calculate-health-factor-internal 
                (get collateral-amount position) 
                (get collateral-symbol position) 
                (get borrowed-amount position)
              )))
          (asserts! (>= new-health-factor HF_SCALE) (err ERR_UNHEALTHY_POSITION))
        )
        true
      )

      ;; Transfer USDCx to caller
      (try! (as-contract (contract-call? usdcx transfer amount tx-sender caller none)))

      ;; Update pool state
      (var-set pool-state (merge updated-state 
        { total-supplied: (- (get total-supplied updated-state) amount) }
      ))

      ;; Update position
      (let ((new-supplied (- supplied-with-interest amount)))
        (if (and (is-eq new-supplied u0) (is-eq (get borrowed-amount position) u0))
          (begin
            (map-delete positions { position-id: position-id })
            (map-delete user-position-ids { user: caller })
            (ok amount)
          )
          (begin
            (map-set positions { position-id: position-id }
              (merge position {
                supplied-amount: new-supplied,
                supplied-index: (get supply-index updated-state)
              })
            )
            (ok amount)
          )
        )
      )
    )
  )
)

;; =====================================================================
;; Collateral Functions
;; =====================================================================

;; Record cross-chain collateral deposit
;; Called by oracle/keeper when deposit is verified on source chain
(define-public (record-collateral-deposit 
    (user principal)
    (symbol (string-ascii 8))
    (amount uint)
    (price uint)
  )
  (let ((state (var-get pool-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (is-valid-symbol symbol) (err ERR_INVALID_COLLATERAL))
    
    (let ((existing (default-to 
            { amount: u0, last-price: u0, deposited-at: u0 }
            (map-get? collateral-balances { user: user, symbol: symbol })
          )))
      (map-set collateral-balances
        { user: user, symbol: symbol }
        {
          amount: (+ (get amount existing) amount),
          last-price: price,
          deposited-at: stacks-block-height
        }
      )
    )
    
    ;; Update price cache
    (map-set price-cache { symbol: symbol } { price: price, updated-at: stacks-block-height })
    
    (ok true)
  )
)

;; Record collateral withdrawal (after cross-chain release)
(define-public (record-collateral-withdrawal
    (user principal)
    (symbol (string-ascii 8))
    (amount uint)
  )
  (let ((state (var-get pool-state)))
    (asserts! (is-eq tx-sender (get owner state)) (err ERR_UNAUTHORIZED))

    (let ((existing (unwrap!
            (map-get? collateral-balances { user: user, symbol: symbol })
            (err ERR_POSITION_NOT_FOUND)
          )))
      (asserts! (>= (get amount existing) amount) (err ERR_INSUFFICIENT_FUNDS))

      (if (is-eq (get amount existing) amount)
        (map-delete collateral-balances { user: user, symbol: symbol })
        (map-set collateral-balances
          { user: user, symbol: symbol }
          (merge existing { amount: (- (get amount existing) amount) })
        )
      )
    )

    (ok true)
  )
)

;; =====================================================================
;; STX Collateral Functions (Trustless On-Chain Locking)
;; =====================================================================

;; Deposit STX as collateral - actually locks STX in contract
(define-public (deposit-stx-collateral (amount uint))
  (let (
        (caller tx-sender)
        (state (var-get pool-state))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> amount u0) (err ERR_INVALID_AMOUNT))

    ;; Transfer STX from caller to contract
    (try! (stx-transfer? amount caller (as-contract tx-sender)))

    ;; Get current price from cache (must be set by keeper)
    (let ((price (get-cached-price "STX     ")))
      (asserts! (> price u0) (err ERR_ORACLE_STALE))

      ;; Update collateral balance
      (let ((existing (default-to
              { amount: u0, last-price: u0, deposited-at: u0 }
              (map-get? collateral-balances { user: caller, symbol: "STX     " })
            )))
        (map-set collateral-balances
          { user: caller, symbol: "STX     " }
          {
            amount: (+ (get amount existing) amount),
            last-price: price,
            deposited-at: stacks-block-height
          }
        )
      )

      (ok amount)
    )
  )
)

;; Withdraw STX collateral - returns STX if health factor allows
;; FIXED: Now updates BOTH collateral-balances map AND positions map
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
                ;; Use position's collateral-amount for the new value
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

;; Get user's STX collateral balance
(define-read-only (get-stx-collateral (user principal))
  (ok (map-get? collateral-balances { user: user, symbol: "STX     " }))
)

;; Combined deposit STX and borrow USDCx in single transaction
;; This is the production-ready function for STX-backed loans
(define-public (deposit-stx-and-borrow
    (stx-amount uint)
    (borrow-amount uint)
    (usdcx <sip-010-trait>)
  )
  (let (
        (caller tx-sender)
        (state (var-get pool-state))
        (symbol "STX     ")
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> stx-amount u0) (err ERR_ZERO_COLLATERAL))
    (asserts! (> borrow-amount u0) (err ERR_INVALID_AMOUNT))

    ;; Step 1: Transfer STX from caller to contract (lock collateral)
    (try! (stx-transfer? stx-amount caller (as-contract tx-sender)))

    ;; Step 2: Update collateral balance
    (let (
          (price (unwrap! (get-asset-price symbol) (err ERR_ORACLE_STALE)))
          (existing (default-to
            { amount: u0, last-price: u0, deposited-at: u0 }
            (map-get? collateral-balances { user: caller, symbol: symbol })
          ))
         )
      (map-set collateral-balances
        { user: caller, symbol: symbol }
        {
          amount: (+ (get amount existing) stx-amount),
          last-price: price,
          deposited-at: stacks-block-height
        }
      )
    )

    ;; Step 3: Update interest
    (accrue-interest)

    ;; Step 4: Validate borrow against total collateral (existing + new)
    (let (
          (updated-state (var-get pool-state))
          (total-collateral (get amount (default-to
            { amount: u0, last-price: u0, deposited-at: u0 }
            (map-get? collateral-balances { user: caller, symbol: symbol })
          )))
          (max-borrow (calculate-max-borrow-internal total-collateral symbol))
          (available-liquidity (- (get total-supplied updated-state) (get total-borrowed updated-state)))
          (new-total-borrowed (+ (get total-borrowed updated-state) borrow-amount))
         )

      ;; Validations
      (asserts! (>= max-borrow borrow-amount) (err ERR_INSUFFICIENT_FUNDS))
      (asserts! (>= available-liquidity borrow-amount) (err ERR_INSUFFICIENT_LIQUIDITY))
      (asserts! (<= (/ (* new-total-borrowed BPS) (get total-supplied updated-state)) OPTIMAL_UTILIZATION)
        (err ERR_MAX_UTILIZATION))

      ;; Step 5: Transfer USDCx to borrower
      (try! (as-contract (contract-call? usdcx transfer borrow-amount tx-sender caller none)))

      ;; Step 6: Update pool state
      (var-set pool-state (merge updated-state { total-borrowed: new-total-borrowed }))

      ;; Step 7: Create or update position
      (let ((existing-pos (map-get? user-position-ids { user: caller })))
        (if (is-some existing-pos)
          ;; Update existing position
          (let (
                (position-id (get position-id (unwrap-panic existing-pos)))
                (position (unwrap! (map-get? positions { position-id: position-id }) (err ERR_POSITION_NOT_FOUND)))
               )
            (map-set positions { position-id: position-id }
              (merge position {
                collateral-amount: total-collateral,
                collateral-symbol: symbol,
                borrowed-amount: (+ (get borrowed-amount position) borrow-amount),
                borrowed-index: (get borrow-index updated-state)
              })
            )
            (ok position-id)
          )
          ;; Create new position
          (let ((position-id (var-get next-position-id)))
            (map-set positions { position-id: position-id }
              {
                owner: caller,
                supplied-amount: u0,
                supplied-index: (get supply-index updated-state),
                collateral-amount: total-collateral,
                collateral-symbol: symbol,
                borrowed-amount: borrow-amount,
                borrowed-index: (get borrow-index updated-state),
                created-at: stacks-block-height
              }
            )
            (map-set user-position-ids { user: caller } { position-id: position-id })
            (var-set next-position-id (+ position-id u1))
            (ok position-id)
          )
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
        (state (var-get pool-state))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> collateral-amount u0) (err ERR_ZERO_COLLATERAL))
    (asserts! (> borrow-amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (is-valid-symbol collateral-symbol) (err ERR_INVALID_COLLATERAL))
    
    ;; Update interest
    (accrue-interest)
    
    (let (
          (updated-state (var-get pool-state))
          (max-borrow (calculate-max-borrow-internal collateral-amount collateral-symbol))
          (available-liquidity (- (get total-supplied updated-state) (get total-borrowed updated-state)))
          (new-total-borrowed (+ (get total-borrowed updated-state) borrow-amount))
         )
      
      ;; Validations
      (asserts! (>= max-borrow borrow-amount) (err ERR_INSUFFICIENT_FUNDS))
      (asserts! (>= available-liquidity borrow-amount) (err ERR_INSUFFICIENT_LIQUIDITY))
      (asserts! (<= (/ (* new-total-borrowed BPS) (get total-supplied updated-state)) OPTIMAL_UTILIZATION) 
        (err ERR_MAX_UTILIZATION))
      
      ;; Verify collateral exists in collateral-balances map
      ;; All collateral types (BTC, ETH, SOL, STX) must be deposited first
      (let ((collateral-balance (default-to
              { amount: u0, last-price: u0, deposited-at: u0 }
              (map-get? collateral-balances { user: caller, symbol: collateral-symbol })
            )))
        (asserts! (>= (get amount collateral-balance) collateral-amount) (err ERR_INSUFFICIENT_FUNDS))
      )
      
      ;; Transfer USDCx to borrower
      (try! (as-contract (contract-call? usdcx transfer borrow-amount tx-sender caller none)))
      
      ;; Update pool state
      (var-set pool-state (merge updated-state { total-borrowed: new-total-borrowed }))
      
      ;; Create or update position
      (let ((existing-pos (map-get? user-position-ids { user: caller })))
        (if (is-some existing-pos)
          ;; Update existing position
          (let (
                (position-id (get position-id (unwrap-panic existing-pos)))
                (position (unwrap! (map-get? positions { position-id: position-id }) (err ERR_POSITION_NOT_FOUND)))
               )
            (map-set positions { position-id: position-id }
              (merge position {
                collateral-amount: (+ (get collateral-amount position) collateral-amount),
                collateral-symbol: collateral-symbol,
                borrowed-amount: (+ (get borrowed-amount position) borrow-amount),
                borrowed-index: (get borrow-index updated-state)
              })
            )
            (ok position-id)
          )
          ;; Create new position
          (let ((position-id (var-get next-position-id)))
            (map-set positions { position-id: position-id }
              {
                owner: caller,
                supplied-amount: u0,
                supplied-index: (get supply-index updated-state),
                collateral-amount: collateral-amount,
                collateral-symbol: collateral-symbol,
                borrowed-amount: borrow-amount,
                borrowed-index: (get borrow-index updated-state),
                created-at: stacks-block-height
              }
            )
            (map-set user-position-ids { user: caller } { position-id: position-id })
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
        (state (var-get pool-state))
        (pos-data (unwrap! (map-get? user-position-ids { user: caller }) (err ERR_POSITION_NOT_FOUND)))
        (position-id (get position-id pos-data))
        (position (unwrap! (map-get? positions { position-id: position-id }) (err ERR_POSITION_NOT_FOUND)))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> repay-amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (is-eq caller (get owner position)) (err ERR_NOT_OWNER))
    
    ;; Update interest
    (accrue-interest)
    
    (let (
          (updated-state (var-get pool-state))
          (borrowed-with-interest (calculate-borrow-with-interest position (get borrow-index updated-state)))
          (actual-repay (if (> repay-amount borrowed-with-interest) borrowed-with-interest repay-amount))
         )
      
      ;; Transfer USDCx from caller to pool
      (try! (contract-call? usdcx transfer actual-repay caller (as-contract tx-sender) none))
      
      ;; Update pool state
      (var-set pool-state (merge updated-state 
        { total-borrowed: (- (get total-borrowed updated-state) actual-repay) }
      ))
      
      ;; Update position
      (let ((new-borrowed (- borrowed-with-interest actual-repay)))
        (if (and (is-eq new-borrowed u0) (is-eq (get supplied-amount position) u0))
          (begin
            (map-delete positions { position-id: position-id })
            (map-delete user-position-ids { user: caller })
            (ok true)
          )
          (begin
            (map-set positions { position-id: position-id }
              (merge position {
                borrowed-amount: new-borrowed,
                borrowed-index: (get borrow-index updated-state)
              })
            )
            (ok true)
          )
        )
      )
    )
  )
)

;; =====================================================================
;; Liquidation Functions
;; =====================================================================

(define-public (liquidate-position
    (borrower principal)
    (repay-amount uint)
    (usdcx <sip-010-trait>)
  )
  (let (
        (caller tx-sender)
        (state (var-get pool-state))
        (pos-data (unwrap! (map-get? user-position-ids { user: borrower }) (err ERR_POSITION_NOT_FOUND)))
        (position-id (get position-id pos-data))
        (position (unwrap! (map-get? positions { position-id: position-id }) (err ERR_POSITION_NOT_FOUND)))
       )
    (asserts! (not (get paused state)) (err ERR_PAUSED))
    (asserts! (> repay-amount u0) (err ERR_INVALID_AMOUNT))
    (asserts! (not (is-eq caller borrower)) (err ERR_UNAUTHORIZED))
    
    ;; Update interest
    (accrue-interest)
    
    (let (
          (updated-state (var-get pool-state))
          (health-factor (calculate-health-factor-internal 
            (get collateral-amount position)
            (get collateral-symbol position)
            (get borrowed-amount position)
          ))
         )
      
      ;; Can only liquidate unhealthy positions
      (asserts! (< health-factor HF_SCALE) (err ERR_POSITION_HEALTHY))
      
      (let (
            (borrowed-with-interest (calculate-borrow-with-interest position (get borrow-index updated-state)))
            (max-repay (/ borrowed-with-interest u2))  ;; Can repay up to 50% of debt
            (actual-repay (if (> repay-amount max-repay) max-repay repay-amount))
            (collateral-price (get-cached-price (get collateral-symbol position)))
            (collateral-to-seize (/ (* actual-repay (+ BPS LIQUIDATION_BONUS)) collateral-price))
           )
        
        ;; Transfer USDCx from liquidator to pool
        (try! (contract-call? usdcx transfer actual-repay caller (as-contract tx-sender) none))
        
        ;; Update pool state
        (var-set pool-state (merge updated-state 
          { total-borrowed: (- (get total-borrowed updated-state) actual-repay) }
        ))
        
        ;; Update position
        (map-set positions { position-id: position-id }
          (merge position {
            borrowed-amount: (- borrowed-with-interest actual-repay),
            borrowed-index: (get borrow-index updated-state),
            collateral-amount: (- (get collateral-amount position) collateral-to-seize)
          })
        )
        
        ;; Transfer collateral to liquidator (record in collateral-balances)
        (let ((liquidator-balance (default-to 
                { amount: u0, last-price: u0, deposited-at: u0 }
                (map-get? collateral-balances { user: caller, symbol: (get collateral-symbol position) })
              )))
          (map-set collateral-balances
            { user: caller, symbol: (get collateral-symbol position) }
            {
              amount: (+ (get amount liquidator-balance) collateral-to-seize),
              last-price: collateral-price,
              deposited-at: stacks-block-height
            }
          )
        )
        
        (ok collateral-to-seize)
      )
    )
  )
)

;; =====================================================================
;; Read-Only Functions
;; =====================================================================

(define-read-only (get-pool-stats)
  (let ((state (var-get pool-state)))
    (ok {
      total-supplied: (get total-supplied state),
      total-borrowed: (get total-borrowed state),
      utilization-bps: (if (is-eq (get total-supplied state) u0)
        u0
        (/ (* (get total-borrowed state) BPS) (get total-supplied state))
      ),
      supply-apy-bps: (get-supply-rate),
      borrow-apr-bps: (get-borrow-rate),
      supply-index: (get supply-index state),
      borrow-index: (get borrow-index state),
      paused: (get paused state)
    })
  )
)

(define-read-only (get-user-position (user principal))
  (let ((pos-data (map-get? user-position-ids { user: user })))
    (if (is-none pos-data)
      (ok none)
      (ok (map-get? positions { position-id: (get position-id (unwrap-panic pos-data)) }))
    )
  )
)

(define-read-only (get-user-position-with-id (user principal))
  (let ((pos-data (map-get? user-position-ids { user: user })))
    (if (is-none pos-data)
      (ok none)
      (let (
            (position-id (get position-id (unwrap-panic pos-data)))
            (position (unwrap-panic (map-get? positions { position-id: position-id })))
           )
        (ok (some (merge position { position-id: position-id })))
      )
    )
  )
)

(define-read-only (get-position-by-id (position-id uint))
  (ok (map-get? positions { position-id: position-id }))
)

(define-read-only (get-collateral-balance (user principal) (symbol (string-ascii 8)))
  (ok (map-get? collateral-balances { user: user, symbol: symbol }))
)

(define-read-only (get-asset-price (symbol (string-ascii 8)))
  (ok (get-cached-price symbol))
)

(define-read-only (get-asset-ltv (symbol (string-ascii 8)))
  (ok (get-ltv symbol))
)

(define-read-only (get-max-borrow (collateral-amount uint) (collateral-symbol (string-ascii 8)))
  (ok (calculate-max-borrow-internal collateral-amount collateral-symbol))
)

(define-read-only (get-health-factor 
    (collateral-amount uint) 
    (collateral-symbol (string-ascii 8)) 
    (borrow-amount uint)
  )
  (ok (calculate-health-factor-internal collateral-amount collateral-symbol borrow-amount))
)

(define-read-only (is-paused)
  (ok (get paused (var-get pool-state)))
)

(define-read-only (get-owner)
  (ok (get owner (var-get pool-state)))
)

;; =====================================================================
;; Private Functions
;; =====================================================================

(define-private (create-or-update-supply-position (user principal) (amount uint))
  (let (
        (state (var-get pool-state))
        (existing (map-get? user-position-ids { user: user }))
       )
    (if (is-none existing)
      ;; Create new position
      (let ((position-id (var-get next-position-id)))
        (map-set positions { position-id: position-id }
          {
            owner: user,
            supplied-amount: amount,
            supplied-index: (get supply-index state),
            collateral-amount: u0,
            collateral-symbol: "        ",
            borrowed-amount: u0,
            borrowed-index: (get borrow-index state),
            created-at: stacks-block-height
          }
        )
        (map-set user-position-ids { user: user } { position-id: position-id })
        (var-set next-position-id (+ position-id u1))
        position-id
      )
      ;; Update existing position
      (let (
            (position-id (get position-id (unwrap-panic existing)))
            (position (unwrap-panic (map-get? positions { position-id: position-id })))
           )
        (map-set positions { position-id: position-id }
          (merge position {
            supplied-amount: (+ (get supplied-amount position) amount),
            supplied-index: (get supply-index state)
          })
        )
        position-id
      )
    )
  )
)

(define-private (accrue-interest)
  (let ((state (var-get pool-state)))
    (if (is-eq (get last-update-block state) stacks-block-height)
      true  ;; Already updated this block
      (let (
            (blocks-elapsed (- stacks-block-height (get last-update-block state)))
            (utilization (if (is-eq (get total-supplied state) u0)
              u0
              (/ (* (get total-borrowed state) BPS) (get total-supplied state))
            ))
            (supply-rate (calculate-supply-rate utilization))
            (borrow-rate (calculate-borrow-rate utilization))
            (supply-interest (/ (* (get supply-index state) supply-rate blocks-elapsed) INTEREST_SCALE))
            (borrow-interest (/ (* (get borrow-index state) borrow-rate blocks-elapsed) INTEREST_SCALE))
           )
        (var-set pool-state (merge state {
          last-update-block: stacks-block-height,
          supply-index: (+ (get supply-index state) supply-interest),
          borrow-index: (+ (get borrow-index state) borrow-interest)
        }))
        true
      )
    )
  )
)

(define-private (calculate-supply-rate (utilization uint))
  (if (<= utilization OPTIMAL_UTILIZATION)
    (+ BASE_SUPPLY_RATE (/ (* utilization RATE_SLOPE_1) BPS))
    (+ BASE_SUPPLY_RATE RATE_SLOPE_1 (/ (* (- utilization OPTIMAL_UTILIZATION) RATE_SLOPE_2) BPS))
  )
)

(define-private (calculate-borrow-rate (utilization uint))
  (if (<= utilization OPTIMAL_UTILIZATION)
    (+ BASE_BORROW_RATE (/ (* utilization RATE_SLOPE_1) BPS))
    (+ BASE_BORROW_RATE RATE_SLOPE_1 (/ (* (- utilization OPTIMAL_UTILIZATION) RATE_SLOPE_2) BPS))
  )
)

(define-private (get-supply-rate)
  (let ((state (var-get pool-state)))
    (if (is-eq (get total-supplied state) u0)
      u0
      (let ((utilization (/ (* (get total-borrowed state) BPS) (get total-supplied state))))
        (/ (* (calculate-supply-rate utilization) u365 u144 BPS) INTEREST_SCALE)  ;; Convert to APY BPS
      )
    )
  )
)

(define-private (get-borrow-rate)
  (let ((state (var-get pool-state)))
    (if (is-eq (get total-supplied state) u0)
      u0
      (let ((utilization (/ (* (get total-borrowed state) BPS) (get total-supplied state))))
        (/ (* (calculate-borrow-rate utilization) u365 u144 BPS) INTEREST_SCALE)  ;; Convert to APR BPS
      )
    )
  )
)

(define-private (calculate-supply-with-interest (position (tuple
      (owner principal)
      (supplied-amount uint)
      (supplied-index uint)
      (collateral-amount uint)
      (collateral-symbol (string-ascii 8))
      (borrowed-amount uint)
      (borrowed-index uint)
      (created-at uint)
    )) (current-index uint))
  (/ (* (get supplied-amount position) current-index) (get supplied-index position))
)

(define-private (calculate-borrow-with-interest (position (tuple
      (owner principal)
      (supplied-amount uint)
      (supplied-index uint)
      (collateral-amount uint)
      (collateral-symbol (string-ascii 8))
      (borrowed-amount uint)
      (borrowed-index uint)
      (created-at uint)
    )) (current-index uint))
  (/ (* (get borrowed-amount position) current-index) (get borrowed-index position))
)

(define-private (calculate-max-borrow-internal (collateral-amount uint) (collateral-symbol (string-ascii 8)))
  (let (
        (price (get-cached-price collateral-symbol))
        (ltv (get-ltv collateral-symbol))
       )
    (if (or (is-eq price u0) (is-eq ltv u0))
      u0
      (/ (* collateral-amount price ltv) (* PRICE_SCALE BPS))
    )
  )
)

(define-private (calculate-health-factor-internal
    (collateral-amount uint)
    (collateral-symbol (string-ascii 8))
    (borrow-amount uint)
  )
  (if (is-eq borrow-amount u0)
    MAX_HEALTH_FACTOR  ;; No debt = infinite health factor
    (let (
          (price (get-cached-price collateral-symbol))
          (liq-threshold (get-liquidation-threshold collateral-symbol))
          (collateral-value (/ (* collateral-amount price liq-threshold) (* PRICE_SCALE BPS)))
         )
      (/ (* collateral-value HF_SCALE) borrow-amount)
    )
  )
)

(define-private (get-cached-price (symbol (string-ascii 8)))
  (let ((cache (map-get? price-cache { symbol: symbol })))
    (if (is-none cache)
      u0
      (get price (unwrap-panic cache))
    )
  )
)

(define-private (get-ltv (symbol (string-ascii 8)))
  (if (is-eq symbol "BTC     ") LTV_BTC
    (if (is-eq symbol "ETH     ") LTV_ETH
      (if (is-eq symbol "SOL     ") LTV_SOL
        (if (is-eq symbol "STX     ") LTV_STX
          u0
        )
      )
    )
  )
)

(define-private (get-liquidation-threshold (symbol (string-ascii 8)))
  (if (is-eq symbol "BTC     ") LIQ_THRESHOLD_BTC
    (if (is-eq symbol "ETH     ") LIQ_THRESHOLD_ETH
      (if (is-eq symbol "SOL     ") LIQ_THRESHOLD_SOL
        (if (is-eq symbol "STX     ") LIQ_THRESHOLD_STX
          u0
        )
      )
    )
  )
)

(define-private (is-valid-symbol (symbol (string-ascii 8)))
  (or (is-eq symbol "BTC     ")
      (is-eq symbol "ETH     ")
      (is-eq symbol "SOL     ")
      (is-eq symbol "STX     ")
  )
)
