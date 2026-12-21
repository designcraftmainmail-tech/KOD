# KOD workbook and application audit

## A. Executive summary

**P0 release decision — keep financial entry in demonstration use.** The React screens simulate an operating portfolio. Recording a payment replaces a pending sample in component state. It neither posts to a cash account nor reduces a shared schedule. The Worker registers health and authentication only. The reviewed Drizzle migration creates one profile table. None of the nine workbook entities has a complete persisted business workflow.

**P1 coverage.** Authentication and profile checks are implemented in source. A single administrator role covers only part of the workbook identity model. The business screens, exports and reminders cannot substantiate balances. The workbook itself reconciles on the tests below. Its example data should stay out of production.

**Evidence boundary.** Static inspection of FE and BE, local SQL and KOD_Table_Examples.xlsx in the KOD root. No application execution, hosted access, credentials, DDL or data changes. Live PostgreSQL objects, grants, MFA enrollment, Worker bindings and runtime behavior are **NOT VERIFIED**. MISSING means absent from reviewed application code or checked-in DDL. UI ONLY means local interaction. MOCK DATA indicates fixture inputs. MATCHED applies to a specific correspondence or calculation. MISMATCHED denotes conflicting semantics. PARTIALLY MATCHED denotes incomplete coverage. P0 denotes a financial or security blocker if used operationally, P1 essential scope, P2 workflow improvements and P3 optional work.

Index!B5:F40 describes a SQLite example. Fields!B8:M99 supplies the rules. Categories!B8:H127 distinguishes SQL choices from examples. Blank cells represent null where specified. The example date is 19 December 2026. Neither display codes nor example counts establish production constraints. Referenced external specifications were unavailable. The matrix uses FE/src/App.tsx:26–51, BE/src/app.ts:9–23 and BE/drizzle/0000_profiles.sql:1–39. Paths below starting with components, sections, pages, layouts or data are relative to FE/src.

## B. Table comparison

|Excel|Frontend|Worker API|Checked-in PostgreSQL|Status|Gap|
|---|---|---|---|---|---|
|parties|/borrowers, BorrowersSection|None|None|MOCK DATA|P1 persistent counterparties and multiple capacities|
|accounts|Party bank details only|None|None|MISSING|P0 cashbook, bank and clearing accounts|
|agreements|/loans Borrower and Sponsor|None|None|UI ONLY|P1 contract kinds, opening principal and funding links|
|installments|Loan table, borrower history|None|None|MISMATCHED|P0 history and next payment cannot represent a schedule|
|payments|/payments, loan actions|None|None|MOCK DATA|P0 posting, allocation, transfer and reversal|
|assets|/assets|None|None|UI ONLY|P1 position and price history|
|roles|Guard and profile|Auth middleware only|kod.profile_role enum|PARTIALLY MATCHED|P1 permission sets|
|users|/login, /mfa-required, /profile|/api/auth/me and session routes|kod.profiles plus external auth.users|PARTIALLY MATCHED|P1 operator administration|
|notification_reads|Disabled navbar bell|None|None|MISSING|P1 user event state|

## C. Field comparison

Each line links the sample column to its Fields row. The rule column includes workbook type, requiredness, default, relationship and entry rule where present. Project equivalents below are local TypeScript or UI concepts except where explicitly identified as database or Auth fields. All financial server validation, persistence and foreign keys are missing from this tree, including for fields with matching labels. A dash means no corresponding field found. UI constraints are detailed in E.


### parties · B9:I16 · 7 examples

data/borrowers.ts:3–40

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 9|party_id|INTEGER · Primary key · Auto ID · SQLite assigns the internal key.|Person.id string combines code and key|
|C / 10|code|TEXT · Required · Create a unique code once. Keep it if the name changes.|BR-/SP- generated locally|
|D / 11|name|TEXT · Required · Use the person’s or organisation’s full name.|name string|
|E / 12|kind|TEXT · Required · Choose both for a borrower who also funds KOD.|role Borrower/Sponsor only|
|F / 13|phone|TEXT · Optional · NULL · Keep prefixes and leading zeros as text.|phone string +94|
|G / 14|email|TEXT · Optional · NULL · Use a contact address, separate from a staff login.|email string|
|H / 15|address|TEXT · Optional · NULL · Enter a town or full address if supplied.|address plus structured parts|
|I / 16|notes|TEXT · Optional · NULL · Record verified profile details.|-|

### accounts · B9:G14 · 5 examples

components/borrowers/CreateAccountDrawer.tsx:101–107

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 17|account_id|INTEGER · Primary key · Auto ID · SQLite assigns the internal key.|-|
|C / 18|name|TEXT · Required · Give each account a unique, recognisable name.|-|
|D / 19|kind|TEXT · Required · Choose cash, bank or a clearing ledger.|-|
|E / 20|opening_on|TEXT · Required · Set the first business date in the register.|-|
|F / 21|opening_ct|INTEGER · Default · 0 · Use the signed balance before that day’s activity.|-|
|G / 22|active|INTEGER · Default · 1 · An inactive account blocks new postings.|-|

### agreements · B9:O22 · 13 examples

data/loans.ts:41–85 and components/loans/NewLoanDrawer.tsx:63–83

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 23|agreement_id|INTEGER · Primary key · Auto ID · SQLite assigns the internal key.|Loan.id string|
|C / 24|code|TEXT · Required · Create a unique reference before saving.|LN-/LIB- sequence|
|D / 25|party_id|INTEGER · Required · parties.party_id · Select a profile with a compatible role.|contact copied by name and phone|
|E / 26|kind|TEXT · Required · This choice determines who owes whom.|profile/type partial|
|F / 27|product|TEXT · Required · Select the product label. SQL accepts any non-empty label.|type preset|
|G / 28|funding_id|INTEGER · Optional · NULL · agreements.agreement_id · Choose a funding agreement. Leave blank for own funds.|–|
|H / 29|start_on|TEXT · Required · Enter the issue date or the contract start.|issueDate local Date|
|I / 30|principal_ct|INTEGER · Required · Agreed limit. Record advances separately in payments.|principal number LKR|
|J / 31|rate_bp|INTEGER · Conditional · NULL · Required for flat and reducing schedules. Store basis points.|rate display string with basis|
|K / 32|method|TEXT · Default · manual · Manual uses the agreed schedule. Default is manual.|fixed/variable describes rate behavior|
|L / 33|term_months|INTEGER · Optional · NULL · Enter a positive whole number if the term is fixed.|months number|
|M / 34|opening_on|TEXT · Conditional · NULL · Required when carrying unpaid principal into KOD.|-|
|N / 35|opening_ct|INTEGER · Default · 0 · Use only the unpaid amount at cutover. New contracts start at zero.|-|
|O / 36|notes|TEXT · Optional · NULL · Record special terms or the old reference.|settlement.notes only|

### installments · B9:H34 · 25 examples

data/borrowers.ts:3–40

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 37|installment_id|INTEGER · Primary key · Auto ID · SQLite assigns a separate key to each due item.|Instalment.id identifies demo payment|
|C / 38|agreement_id|INTEGER · Required · agreements.agreement_id · Choose the contract once. The app links all its dues.|loanId string|
|D / 39|sequence_no|INTEGER · Required · Number dues within an agreement. Do not reuse a sequence.|-|
|E / 40|due_on|TEXT · Required · Use the first agreed date and payment cycle, or enter a manual date.|Loan.dueDate next only|
|F / 41|principal_ct|INTEGER · Default · 0 · Split the principal over the term. Interest-only rows use zero.|payment scalar only|
|G / 42|interest_ct|INTEGER · Default · 0 · Use the agreed rate and method or a manual return amount.|-|
|H / 43|fee_ct|INTEGER · Default · 0 · Add an agreed charge when applicable. Default is zero.|-|

### payments · B9:V38 · 29 examples

data/payments.ts:3–26

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 44|payment_id|INTEGER · Primary key · Auto ID · SQLite assigns the transaction key.|paymentId string|
|C / 45|receipt_no|TEXT · Required · Reuse this unique code if a save request is retried.|paymentId candidate, receipt is a File|
|D / 46|paid_on|TEXT · Required · Use the actual business date. Future dues stay in the schedule.|date string|
|E / 47|kind|TEXT · Required · Choose the reason for the payment. This sets its direction.|category and sign partial|
|F / 48|account_id|INTEGER · Required · accounts.account_id · Choose a compatible account. For transfers select the source.|-|
|G / 49|to_account_id|INTEGER · Conditional · NULL · accounts.account_id · Transfers require a different destination account.|-|
|H / 50|agreement_id|INTEGER · Conditional · NULL · agreements.agreement_id · Required for disburse, fund, repay and payout.|id string / embedded agreement|
|I / 51|installment_id|INTEGER · Conditional · NULL · installments.installment_id · Select a due item on this agreement for repay or payout.|-|
|J / 52|asset_id|INTEGER · Conditional · NULL · assets.asset_id · Choose a holding for purchases, sales or asset income.|-|
|K / 53|amount_ct|INTEGER · Required · Enter a positive amount even on payouts and reversals.|signed amount number LKR|
|L / 54|interest_ct|INTEGER · Default · 0 · Confirm the interest portion of a repayment or payout.|allocation.interest optional number|
|M / 55|fee_ct|INTEGER · Default · 0 · Confirm charges separately. Other movements use zero.|allocation.fees optional number|
|N / 56|category|TEXT · Conditional · NULL · Required for general income and expense. SQL accepts free text.|category mixes purpose and direction|
|O / 57|method|TEXT · Required · Choose cash, bank transfer or cheque.|Cash or Bank transfer|
|P / 58|reference|TEXT · Conditional · NULL · Required for bank and cheque payments. Optional for cash.|-|
|Q / 59|status|TEXT · Default · pending · Starts pending. Confirm, cancel or mark a cheque returned.|Completed/Pending/Rejected|
|R / 60|reversal_of|INTEGER · Conditional · NULL · payments.payment_id · Reverse the selected confirmed receipt in full. Give a reason.|-|
|S / 61|recorded_by|INTEGER · Required · users.user_id · Use the staff ID from the authenticated session.|recordedBy display string|
|T / 62|confirmed_by|INTEGER · Conditional · NULL · users.user_id · Set the approver ID only when confirming the payment.|-|
|U / 63|created_at|TEXT · Default · UTC now · SQLite records the UTC insert time separately from the payment date.|-|
|V / 64|memo|TEXT · Conditional · NULL · Required for a reversal. Include the reason or related receipt.|-|

### assets · B9:R19 · 10 examples

data/assets.ts:1–55

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 65|asset_id|INTEGER · Primary key · Auto ID · SQLite assigns the internal key.|id string or UUID|
|C / 66|code|TEXT · Required · Generate one unique portfolio reference.|sample AS- id doubles as code|
|D / 67|kind|TEXT · Required · The selected class determines which fields appear.|category all five labels|
|E / 68|name|TEXT · Required · Use a meaningful security or deposit name.|name|
|F / 69|ticker|TEXT · Optional · NULL · Optional for stocks and bonds only.|detail for stock|
|G / 70|purity|TEXT · Optional · NULL · Choose the gold grade for a gold holding only.|gold.purity|
|H / 71|bank|TEXT · Conditional · NULL · A bank name is required for savings and fixed deposits.|savings/deposit.bank|
|I / 72|last_four|TEXT · Optional · NULL · Keep only the last four digits, including leading zeros.|accountEnding|
|J / 73|quantity_milli|INTEGER · Conditional · NULL · Store thousandths for stocks, bonds and gold.|shares number or gold.weight string|
|K / 74|unit_cost_ct|INTEGER · Optional · NULL · Enter the cost per whole unit or gram when available.|gold.cost string|
|L / 75|unit_price_ct|INTEGER · Conditional · NULL · Required for stocks, bonds and gold. Use the price per unit or gram.|-|
|M / 76|balance_ct|INTEGER · Conditional · NULL · Savings balance or FD principal. Leave blank for priced holdings.|amount number across classes|
|N / 77|rate_bp|INTEGER · Optional · NULL · Store deposit rates in basis points.|rate or interest strings|
|O / 78|start_on|TEXT · Conditional · NULL · Required for a fixed deposit. Optional for a bond.|deposit.start|
|P / 79|maturity_on|TEXT · Conditional · NULL · Required for an FD. Must follow its start date.|deposit.maturity|
|Q / 80|payout_cycle|TEXT · Optional · NULL · Choose the contractual frequency when applicable.|deposit.payment|
|R / 81|as_of|TEXT · Required · Enter the date of the price or account statement.|date string|

### roles · B9:J14 · 5 examples

BE/src/middleware/auth.ts:49–63

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 82|role_id|INTEGER · Primary key · Auto ID · IDs 1 to 4 are preset. SQLite assigns new IDs if omitted.|-|
|C / 83|name|TEXT · Required · Give each permission set a unique name.|SUPER_ADMIN enum only|
|D / 84|payments|INTEGER · Default · 0 · Level 2 permits recording and confirming payments.|-|
|E / 85|loans|INTEGER · Default · 0 · Level 1 permits viewing loans and schedules.|-|
|F / 86|people|INTEGER · Default · 0 · Covers borrower profiles and sponsor agreements.|-|
|G / 87|reports|INTEGER · Default · 0 · Level 2 includes export. Check the source section too.|-|
|H / 88|assets|INTEGER · Default · 0 · Level 0 hides holdings and asset alerts.|-|
|I / 89|settings|INTEGER · Default · 0 · Level 1 permits review. Level 2 manages staff and roles.|-|
|J / 90|notifications|INTEGER · Default · 0 · Level 2 manages the inbox. Events follow source access.|-|

### users · B9:G15 · 6 examples

BE/drizzle/0000_profiles.sql:3–16

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 91|user_id|INTEGER · Primary key · Auto ID · SQLite assigns the internal staff key.|profiles.id UUID|
|C / 92|role_id|INTEGER · Required · roles.role_id · Select exactly one role for the staff member.|profiles.role enum required|
|D / 93|display_name|TEXT · Required · Use the name staff should see on payment records.|full_name text required|
|E / 94|email|TEXT · Required · Staff addresses must be unique, ignoring case.|verified Auth email|
|F / 95|auth_subject|TEXT · Conditional · NULL · The identity provider supplies a unique ID. Required when active.|same UUID as auth.users.id|
|G / 96|active|INTEGER · Default · 0 · New accounts default to inactive. Activate after verification.|is_active boolean default true|

### notification_reads · B9:D15 · 6 examples

layouts/Navbar.tsx:40–41

|Column / Fields row|Excel field|Workbook rule|Project equivalent or gap|
|---|---|---|---|
|B / 97|user_id|INTEGER · Primary key · users.user_id · Use the signed-in employee. Each reader has a separate flag.|-|
|C / 98|event_key|TEXT · Primary key · Copy the key from v_alerts when the user opens the alert.|-|
|D / 99|read_at|TEXT · Default · UTC now · The database records the time in UTC. Delete the row to mark unread.|-|

### Choice inventory and semantics

Contiguous groups from Categories. Preserve the distinction between enforced lists, suggested labels and calculated outputs.

|Categories rows|Field|Source|Workbook values|
|---|---|---|---|
|9, 10, 11, 12, 13|parties.kind|SQL list|borrower, sponsor, both, lender, issuer|
|14, 15, 16|accounts.kind|SQL list|cash, bank, ledger|
|17, 18|accounts.active|SQL list|1, 0|
|19, 20, 21, 22, 23|agreements.kind|SQL list|loan, lease, investment, sponsor, borrowing|
|24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34|agreements.product|Product label|Personal loan, Business loan, Education loan, Equipment lease, Short-term investment, Long-term investment, Sponsor funding, Bank term loan, Gold loan, Youth loan, FD-backed loan|
|35, 36, 37|agreements.method|SQL list|flat, reducing, manual|
|38, 39|agreements.funding_id|Web choice|NULL, 1|
|40, 41, 42, 43|installments.components|Example|Principal and interest, Interest only, With fees, Opening schedule|
|44, 45, 46, 47, 48, 49, 50, 51, 52, 53|payments.kind|SQL list|disburse, repay, fund, payout, expense, income, transfer, asset_buy, asset_sell, asset_income|
|54, 55, 56|payments.method|SQL list|cash, bank, cheque|
|57, 58, 59, 60|payments.status|SQL list|pending, confirmed, returned, cancelled|
|61, 62, 63, 64, 65, 66, 67|payments.category|Category label|Office supplies, Rent, Utilities, Travel, Other, Service fees, Commission|
|68|payments.reversal_of|Web action|24|
|69, 70, 71, 72, 73|assets.kind|SQL list|stock, bond, gold, savings, fd|
|74, 75, 76|assets.purity|Web choice|24K, 22K, 18K|
|77, 78, 79, 80|assets.payout_cycle|Web choice|At maturity, Monthly, Quarterly, Annually|
|81, 82, 83, 84, 85|roles.name|Role name|Administrator, Finance officer, Loan officer, Viewer, Access reviewer|
|86, 87, 88|roles.payments|SQL list|0, 1, 2|
|89, 90, 91|roles.loans|SQL list|0, 1, 2|
|92, 93, 94|roles.people|SQL list|0, 1, 2|
|95, 96, 97|roles.reports|SQL list|0, 1, 2|
|98, 99, 100|roles.assets|SQL list|0, 1, 2|
|101, 102, 103|roles.settings|SQL list|0, 1, 2|
|104, 105, 106|roles.notifications|SQL list|0, 1, 2|
|107, 108|users.active|SQL list|1, 0|
|109, 110|notification_reads.read_at|Web action|Timestamp, No row|
|111, 112, 113, 114, 115|v_alerts.event|SQL view|overdue, due_today, upcoming, pending, maturity|
|116, 117, 118|v_agreements.status|App result|Active, Overdue, Settled|
|119, 120, 121, 122, 123|v_installments.loan age|App result|Current / future, 1–30 days, 31–60 days, 61–90 days, Over 90 days|
|124, 125, 126, 127|Reports.report type|App result|Cash flow, Loan aging, Asset allocation, Sponsor funding|

## D. Financial logic and independent checks

**MATCHED within the workbook.** The following calculations use sample rows only. The spreadsheet contains 36 formulas. Index!D9:E17 counts columns and populated first keys, D18:E18 adds the nine counts. Results!F9:F15 divides supplied cents by 100. F28:F32 adds principal and charges and C33:F33 sums each column. The underlying view figures and B20:H23 report text are supplied examples. These formulas alone cannot validate a ledger. Recalculation against cached formula values and underlying sample rows follows.


|Results|Manual calculation in LKR|Recomputed LKR|
|---|---|---|
|B9:H9|payments!B31:V31 RC-022 reduces principal by 5,000 − 900 interest − 100 fee|-4,000.00|
|B10:H10|accounts!B10:G10 opening 80,000 − 1,200.50 + 3,500 + 5,000 through RC-022|87,299.50|
|B11:H11|13 December operating result includes 900 + 100 only|1,000.00|
|B12:H12|installments!B21:H21 remaining 16,000 + 3,600 + 400|20,000.00|
|B13:H13|agreements!B15:O15 lease advanced 60,000 less 4,000 principal|56,000.00|
|B14:H14|assets!B12:R12 AS-003 uses 12,500 thousandths × 25,000 per gram ÷ 1,000|312,500.00|
|B15:H15|12 December due date has passed. User 1 reading the alert in notification_reads!B10:D10 does not settle it|20,000.00|

**Cash flow · Results row 20.** Confirmed payments!B18:V38 only, inclusive 1–19 December. Signed external totals in LKR follow.

|Kind|Net LKR|
|---|---|
|expense|-22,130.50|
|asset_buy|-15,000.00|
|income|4,550.00|
|repay|157,500.00|
|asset_sell|3,300.00|
|asset_income|240.00|
|payout|-153,000.00|
|Total|-24,540.50|

RC-014 moves 50,000 from account 3 to 2 and nets to zero. RC-024 and RC-025 cancel, leaving RC-026 expense 480. RC-021 returned, RC-027 cancelled and RC-029 pending have no effect. Including November gives the following bridge from accounts!B10:G14 through payments!B10:V38.

|Account ID|Opening LKR|Net movement|Closing LKR|
|---|---|---|---|
|1|80,000.00|5,969.50|85,969.50|
|2|1,200,000.00|-208,010.00|991,990.00|
|3|50,000.00|102,500.00|152,500.00|
|4|0.00|0.00|0.00|
|5|0.00|0.00|0.00|
|All|1,330,000.00|-99,540.50|1,230,459.50|

**Loan aging · Results rows 21 and 27–33.** Rebuilt from installments!B10:H34 after confirmed allocations. LN-003 settles via RC-015. LN-002 has two principal slices of 50,000 remaining after RC-018. Its reducing charges fall from 1,500 to 1,000 to 500. LN-001 has three 40,000 slices plus 1,200 each. Interest matches 1,200 basis points annually divided by 12 on original principal for this flat example. Due today stays current despite RC-029. LN-004 has five unpaid 21,000 items aged 126, 95, 65, 34 and 4 days.

|Age|Items|Principal|Charges|Due LKR|
|---|---|---|---|---|
|Current / future|5|220000.0|5100.0|225100.0|
|1–30 days|1|20000.0|1000.0|21000.0|
|31–60 days|1|20000.0|1000.0|21000.0|
|61–90 days|1|20000.0|1000.0|21000.0|
|Over 90 days|2|40000.0|2000.0|42000.0|
|All open loans|10|320000.0|10100.0|330100.0|

Overdue loans total **105,000**. Adding the lease would inflate this measure by 20,000. Product examples do not establish a universal day-count, fee priority, holiday or rounding rule.

**Portfolio · Results row 22.** Assets rows 10–19 give 120 shares × 112.50 = 13,500, bonds 10 × 1,000 = 10,000, gold 312,500 + 184,800 + 81,700, savings 125,000 and four deposits 900,000. Total **1,627,500**. Use current prices for holdings and balances for deposits. Buying 150 and selling 30 shares leaves 120. Cash spent less sale proceeds is a different measure.

**Funding · Results row 23.** SP-001 opening 500,000, RC-007 entirely interest, plus SP-002 RC-008 funding 60,000 gives **560,000**. Bank borrowing BK-001 receives 300,000 and repays 150,000 principal plus 3,000 interest. Including three opening debts adds 90,000 for aggregate bank principal 240,000. IN-001 settles through RC-013 and IN-002 carries 60,000. The 100,000 face value of IN-002 must not replace its opening balance. Agreement principal reconciliation follows.


|Agreement kind|Recomputed outstanding LKR by code|Total LKR|
|---|---|---|
|loan|LN-001 120,000.00, LN-002 100,000.00, LN-003 0.00, LN-004 100,000.00|320,000.00|
|lease|LS-001 56,000.00|56,000.00|
|sponsor|SP-001 500,000.00, SP-002 60,000.00|560,000.00|
|borrowing|BK-001 150,000.00, BK-002 30,000.00, BK-003 20,000.00, BK-004 40,000.00|240,000.00|
|investment|IN-001 0.00, IN-002 60,000.00|60,000.00|

### Where the project diverges

* **P0 MISMATCHED payment allocation.** components/payments/PaymentDrawer.tsx:70–80 caps interest at 500 and sets fees to zero on completed non-expenses. components/payments/PaymentDocument.tsx:75–77 derives principal from this split. Applying that rule to RC-022 would imply 4,500 principal instead of 4,000 and understate lease principal by 500. The drawer has no lease option, so this is a rule comparison. The separate sections/dashboard/LoanTableSection.tsx:184 calls data/loans.ts:73 onward, where all 5,000 would reduce principal. Neither action updates the other dataset.
* **P0 MISMATCHED schedule and precision.** components/loans/NewLoanDrawer.tsx:63–83 rounds principal divided by term to cents, even with nonzero interest. LN-001 would show 40,000 before the required 1,200 charge. Three installments at 33.33 for 100 would leave 0.01. data/loans.ts:41–64 rounds demo installments differently. Lines 73 onward advance dates on exact full-installment equality. Split payments cannot reliably advance the correct due row. data/borrowers.ts:32–40 reconstructs past payments from progress. Preserve exact cents, basis points and thousandths, allocate residual cents deterministically and test cumulative partial payments.
* **P1 MISSING posting views.** data/payments.ts:72–91 groups signed Completed rows by period. No distinction between operating result, principal and internal transfers. RC-022 is 5,000 inflow but 1,000 operating result. No equivalents for v_posted, v_cashbook, v_daily, v_installments, v_agreements, v_portfolio or v_alerts in repository SQL.
* **P1 MISMATCHED assets.** sections/assets/AssetsSection.tsx:17–26 includes rows through the selected month and data/assets.ts:55–59 sums amounts. components/assets/AssetForm.tsx:105–156 multiplies weight by cost, signs stock sales and stores deposit parameters. AS-003 cost implies 293,750 against 312,500 market value, a difference of 18,750. Repeated balance snapshots could be summed twice. No linked trade settlement, price history, income posting or maturity processing.
* **P1 MOCK DATA dashboard and dates.** data/dashboard.ts:2–107 supplies fixed totals, chart points and transactions, including sponsor and loan counts. data/payments.ts:26–55 anchors months to December 2026 and a demo day of the 14th. data/loans.ts:41–64 uses relative dates. The drawer uses local calendar dates and the payment formatter uses UTC. No shared Colombo business-date cutoff. Define calendar month-end behavior and keep UTC event timestamps separate from date-only business dates.

## E. Screens, actions and validation

No persistent CRUD endpoints were found for any of the nine sheets as independent business resources. Authentication operations are covered separately. Financial deletion is not a recommended substitute for reversals.

|Area and status|Existing behavior and source|Missing or different|
|---|---|---|
|Parties · MOCK DATA|sections/borrowers/BorrowersSection.tsx:16–64 lists by month and role, adds and updates locally. components/borrowers/CreateAccountDrawer.tsx:56–112 generates IDs, checks email collisions and local phone format. Extra NIC, birthday, image, blocked state, files and bank details.|P1 A single person like P-003 must support both roles without duplicate profiles. Add lender and issuer support, stable codes and optional contact handling. P2 search across capacities.|
|Accounts · MISSING|The account drawer creates a person with optional bank details. An asset bank suffix identifies a holding.|P0 No ledger list, opening balances, account choice, transfer destination, inactivity rules, running entries or account/date reconciliation.|
|Agreements · UI ONLY|sections/loans/LoansSection.tsx:29–85 stores separate monthly borrower and sponsor arrays. sections/dashboard/LoanTableSection.tsx:44–124 has status, duration, identity, issue date, principal, rate, next due, progress and export. Extra phone, settlement, progress and SMS flow.|P1 No durable contract editing, funding source, independent party key, leases, investments or bank debt. NewLoanDrawer.tsx:10–16 pairs Borrower with a Sponsor label and Sponsor with Loan. Verify intent. Fixed/variable cannot encode flat/reducing/manual. Completed roughly corresponds to Settled. Upcoming and relative due labels require a separate derived state.|
|Installments · MISMATCHED|Upcoming queue in sections/loans/LoansSection.tsx:15–28 and synthetic borrower history.|P1 Need sequence editor, manual schedule, component balances, aging buckets and as-of filters.|
|Payments · MOCK DATA|sections/payments/PaymentsSection.tsx:17–60 maps over an existing pending row. components/payments/PaymentTable.tsx:19–51 searches by name/ID, filters status, exports and displays ID/date, category, method, amount, status and detail. PaymentDrawer.tsx:46–79,118–155 checks positivity, optional balance ceiling and file type/size.|P0 No independent receipt creation or immutable confirmation. Loan Payment resembles repay, Sponsor Payout resembles payout and Operating Expense resembles expense. Cash and bank correspond. Cheque, returned vs cancelled, other kinds, account filters, reversal and actor controls are absent. A receipt attachment cannot ensure a unique receipt number.|
|Assets · UI ONLY|components/assets/AssetTable.tsx:19–56 has category/search, export, asset, position, amount and view. AssetForm.tsx:8–27,53–99,122–156 supports five categories, preset banks/tickers, deposit basis and rate type, payout period and term checks. Local add/edit.|P1 Separate current holding, quoted price and cash trades. Validate quantities and class-specific fields. P2 maturity filters and valuation history.|
|Reports · MISSING|pages/ReportsPage.tsx:1–11 renders an empty state. List exports reflect local arrays.|P1 Cash flow, loan aging, allocation and sponsor reports with dates, account and agreement drilldown.|
|Roles and users · PARTIALLY MATCHED|Profile, password and MFA flows only. No operator directory routes in FE/src/App.tsx:26–51.|P1 Decide whether delegated access is required. No permission editor, operator provisioning form or role assignment API.|
|Alerts · UI ONLY|layouts/Navbar.tsx:40–41 disables Notifications. Toast dismissal and reminders are transient.|P1 Missing derived events, unread counts, per-user read/unread, filters and acknowledgement persistence.|

## F. Security and financial integrity

**Implemented in source.** FE/src/lib/auth.ts:26 uses the Worker. FE/src/components/AuthGuard.tsx and FE/src/context/AuthProvider.tsx coordinate navigation. BE/src/app.ts:9–23 installs CORS and CSRF before health and auth. BE/src/routes/auth.ts:65–143 mounts password and MFA routes plus login, refresh, logout and me. BE/src/routes/passwords.ts:80–132 handles forgot, reset and guarded change. BE/src/routes/mfa.ts:46–163 checks identity and profile for status, enrollment, challenge and verification and checks elevated assurance. BE/src/auth/session.ts:11–56 uses Secure, HttpOnly, Strict cookies and parsed claims. BE/src/middleware/auth.ts:8–63 checks state-changing request headers, session guard, expiry, Supabase user identity, verified email, active profile, SUPER_ADMIN and business AAL2. The local-only exception in BE/src/config/env.ts:33–35 requires local runtime and an explicit false setting. Deployed code defaults to MFA. Keep all new business routes behind this gate. An authenticated pre-MFA session for enrollment does not establish business access.

**Database source controls.** BE/drizzle/0000_profiles.sql:3–39 uses a UUID primary key referencing auth.users with cascading profile deletion, nonblank full name, non-null role, active flag, timestamps and update trigger. The primary key provides the identity lookup index. Forced RLS restricts runtime reads to the active subject. Broad grants are revoked and runtime reads only id, full_name and role. BE/src/db/profile.ts:7–23 validates the ID, checks project alignment and sets transaction-local identity. BE/scripts/step-3-supabase.sql:12–23,30–74,89–96 covers role and installation checks. The profile transaction supplies no evidence of financial atomicity. No deployed privileges were queried. Existing authentication test source BE/tests/auth.test.ts:202–319 was inspected statically. No tests were run.

**P0 prerequisites for real money.** There is no local payment schema to enforce unique receipts, prevent duplicate confirmation, serialize competing allocations or roll back partial settlement. This is a missing control surface in the proposed financial workflow, with no evidence of actual production loss. Require one transaction for state transition, allocations, linked movements and both transfer legs. Use unique request keys and receipts, guarded transitions, locked balance checks, immutable confirmed amounts, one linked reversal per original and a replacement receipt for corrections. Reject over-allocation, negative components, incompatible links and same-account transfers. Bind actors to verified sessions. Check authorization per operation and restrict runtime grants and row access before enabling writes. No evidence that workbook roles are active in production.

## G. Recommended relationships

1. Use stable PostgreSQL keys and separate unique business codes. Link agreements to parties and optionally to a compatible funding agreement. Reject self-links and cycles. Validate opening dates and amounts separately from disbursements.
2. Link installments to agreements with unique (agreement_id, sequence_no). Enforce matching agreement and installment on payments via composite reference. If one receipt can cover several dues, introduce allocation rows and check their totals atomically. That extension requires a product decision.
3. Reference accounts twice for transfers, assets for holding events and payments for reversals. Enforce kind-specific nullability. Retain historical links with restrictive deletion. Index account/date, destination/date, agreement/status, installment, asset/date, funding and open due-date queries.
4. Keep Supabase identity and active profile. If approved, associate profiles with permission roles without weakening AAL2. Retain stable financial actor references independent of cascading Auth deletion. Give notification_reads a composite user/event key and UTC timestamp. Derive alerts from open obligations and isolate read changes to the verified user.
5. Store cents as exact integers with checked bounds, rates in basis points and positions in thousandths. Specify fractional-cent rounding before aggregating. Separate as-of quotes from trades and deposit snapshots. Compute reports from the same confirmed entries.

## H. Implementation roadmap for approval

|Priority|Sequence and acceptance condition|
|---|---|
|P0|Keep demo writes isolated. Verify deployed access read-only with authorization. Define account, identity, posting and reversal invariants. Prove duplicate retries, concurrent confirmations, unauthorized requests and failed transfers leave correct balances.|
|P1|Build counterparties and agreements, schedules and allocations, then integrate holdings and reports. Replace fixture state with shared persisted queries. Reproduce Results rows 9–15, 20–23 and 28–33 at the specified cutoff. Verify permissions and per-user notifications.|
|P2|Add reconciled drilldowns, account and maturity filters, exception handling and consistent labels. Test leap dates, partial installments and residual cents.|
|P3|Improve export presentation and saved report selections after figures reconcile.|

No implementation is authorized by this report.

## Source coverage index

Static source scan. Paths are relative to the KOD root. Line ranges identify files scanned, including supporting code. Generated dependencies, credentials and build outputs are outside the comparison.

|Source|Lines|
|---|---|
|FE/src/App.tsx|1–61|
|FE/src/components/assets/AssetDrawer.tsx|1–30|
|FE/src/components/assets/AssetForm.tsx|1–224|
|FE/src/components/assets/AssetSummary.tsx|1–78|
|FE/src/components/assets/AssetTable.tsx|1–88|
|FE/src/components/AuthGuard.tsx|1–36|
|FE/src/components/AuthLoader.tsx|1–14|
|FE/src/components/borrowers/CreateAccountDrawer.tsx|1–180|
|FE/src/components/borrowers/Directory.tsx|1–55|
|FE/src/components/borrowers/PersonDetails.tsx|1–107|
|FE/src/components/borrowers/PersonDrawer.tsx|1–42|
|FE/src/components/borrowers/ProfileDrawer.tsx|1–27|
|FE/src/components/borrowers/RecentPayments.tsx|1–112|
|FE/src/components/ChangePasswordForm.tsx|1–176|
|FE/src/components/CollapsibleSection.tsx|1–29|
|FE/src/components/dashboard/ActiveLoansCard.tsx|1–18|
|FE/src/components/dashboard/ActivityCard.tsx|1–127|
|FE/src/components/dashboard/Amount.tsx|1–12|
|FE/src/components/dashboard/CashFlowCard.tsx|1–75|
|FE/src/components/dashboard/DashboardEntrance.tsx|1–46|
|FE/src/components/dashboard/FundingCard.tsx|1–19|
|FE/src/components/dashboard/LoanRow.tsx|1–63|
|FE/src/components/dashboard/PanelHeading.tsx|1–10|
|FE/src/components/dashboard/PeriodPicker.tsx|1–17|
|FE/src/components/dashboard/PortfolioCard.tsx|1–167|
|FE/src/components/dashboard/ProfitCard.tsx|1–20|
|FE/src/components/dashboard/TransactionHistory.tsx|1–55|
|FE/src/components/DatePicker.tsx|1–166|
|FE/src/components/DrawerHeader.tsx|1–13|
|FE/src/components/Dropdown.tsx|1–126|
|FE/src/components/EmptySection.tsx|1–19|
|FE/src/components/InputField.tsx|1–65|
|FE/src/components/loans/InstalmentReminder.tsx|1–31|
|FE/src/components/loans/LoanAlertIcon.tsx|1–8|
|FE/src/components/loans/LoanSummary.tsx|1–73|
|FE/src/components/loans/NewLoanDrawer.tsx|1–162|
|FE/src/components/NavIcon.tsx|1–31|
|FE/src/components/PasswordRequirements.tsx|1–27|
|FE/src/components/payments/DueCard.tsx|1–42|
|FE/src/components/payments/FundingFields.tsx|1–51|
|FE/src/components/payments/PaymentDocument.tsx|1–95|
|FE/src/components/payments/PaymentDrawer.tsx|1–166|
|FE/src/components/payments/PaymentProfile.tsx|1–15|
|FE/src/components/payments/PaymentQueue.tsx|1–48|
|FE/src/components/payments/PaymentTable.tsx|1–85|
|FE/src/components/ProfileMenu.tsx|1–79|
|FE/src/components/TableFilter.tsx|1–27|
|FE/src/components/UsernameField.tsx|1–16|
|FE/src/context/AuthProvider.tsx|1–120|
|FE/src/context/dashboard-progress.ts|1–3|
|FE/src/context/ToastProvider.tsx|1–58|
|FE/src/context/useAuth.ts|1–20|
|FE/src/context/useToast.ts|1–12|
|FE/src/data/assets.ts|1–63|
|FE/src/data/borrowers.ts|1–65|
|FE/src/data/dashboard.ts|1–112|
|FE/src/data/loans.ts|1–93|
|FE/src/data/navigation.ts|1–10|
|FE/src/data/payments.ts|1–92|
|FE/src/index.css|1–158|
|FE/src/layouts/AuthLayout.tsx|1–23|
|FE/src/layouts/DashboardLayout.tsx|1–34|
|FE/src/layouts/Navbar.tsx|1–50|
|FE/src/lib/auth.ts|1–207|
|FE/src/lib/export-loans.ts|1–20|
|FE/src/lib/recovery-link.ts|1–24|
|FE/src/lib/validation.ts|1–24|
|FE/src/main.tsx|1–11|
|FE/src/pages/AssetsPage.tsx|1–11|
|FE/src/pages/BorrowersPage.tsx|1–5|
|FE/src/pages/Dashboard.tsx|1–14|
|FE/src/pages/ForgotPasswordPage.tsx|1–102|
|FE/src/pages/LoansPage.tsx|1–11|
|FE/src/pages/LoginPage.tsx|1–141|
|FE/src/pages/MfaRequiredPage.tsx|1–212|
|FE/src/pages/PaymentsPage.tsx|1–11|
|FE/src/pages/ProfilePage.tsx|1–42|
|FE/src/pages/ReportsPage.tsx|1–11|
|FE/src/pages/ResetPasswordPage.tsx|1–113|
|FE/src/sections/assets/assets.css|1–124|
|FE/src/sections/assets/AssetsSection.tsx|1–56|
|FE/src/sections/borrowers/BorrowerDirectory.tsx|1–140|
|FE/src/sections/borrowers/borrowers.css|1–136|
|FE/src/sections/borrowers/BorrowersSection.tsx|1–78|
|FE/src/sections/dashboard/dashboard.css|1–238|
|FE/src/sections/dashboard/DashboardSection.tsx|1–24|
|FE/src/sections/dashboard/loan-table.css|1–182|
|FE/src/sections/dashboard/LoanTableSection.tsx|1–204|
|FE/src/sections/loans/loans.css|1–55|
|FE/src/sections/loans/LoansSection.tsx|1–90|
|FE/src/sections/payments/payments.css|1–240|
|FE/src/sections/payments/PaymentsSection.tsx|1–63|
|BE/src/app.ts|1–25|
|BE/src/auth/passwords.ts|1–43|
|BE/src/auth/session.ts|1–58|
|BE/src/auth/SessionGuard.ts|1–35|
|BE/src/auth/state.ts|1–69|
|BE/src/config/env.ts|1–62|
|BE/src/config/pooler.ts|1–15|
|BE/src/config/supabase.ts|1–50|
|BE/src/db/client.ts|1–25|
|BE/src/db/profile.ts|1–24|
|BE/src/db/schema/profiles.ts|1–22|
|BE/src/index.ts|1–3|
|BE/src/local.ts|1–8|
|BE/src/middleware/auth.ts|1–63|
|BE/src/middleware/cors.ts|1–20|
|BE/src/middleware/error-handler.ts|1–10|
|BE/src/routes/auth.ts|1–143|
|BE/src/routes/health.ts|1–6|
|BE/src/routes/mfa.ts|1–178|
|BE/src/routes/passwords.ts|1–160|
|BE/tests/auth.test.ts|1–909|
|BE/scripts/check-db.ts|1–27|
|BE/scripts/dev.ts|1–19|
|BE/scripts/migrate.ts|1–39|
|BE/scripts/step-3-supabase.sql|1–99|
|BE/drizzle/0000_profiles.sql|1–48|
|BE/drizzle/meta/0000_snapshot.json|1–112|
|BE/drizzle/meta/_journal.json|1–13|
