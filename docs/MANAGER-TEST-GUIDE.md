# ROAD.rw — Manager Test Guide (live)

Portal http://localhost:8080 . Backend already running (PID 23563, jar from 16:31 build).

## Start / stop (you own the DB_PASSWORD secret)
Start:   cd ".../backend" && DB_PASSWORD='<your-value>' java -jar target/roadnet-backend-0.1.0.jar
Frontend: cd ".../frontend" && npm run dev
Stop:    kill <PID>

## Check-card — do each, tick only what you actually saw
| # | You test | Works-if |
|---|----------|----------|
| 1 | Register + full profile wizard | Writes to DB; reload shows profile |
| 2 | Discover -> score -> send introduction | Counts 1 of 10 free messages |
| 3 | Send the 11th free message | Blocked: "free messages used — upgrade" prompt (not generic error) |
| 4 | Moments, comment, react | Create/like appear immediately |
| 5 | Chat + real-time | Other window sees msg without refresh |
| 6 | Wallet top-up, gift w/ fee | Balance changes by fee amount |
| 7 | Report/block -> Safety Center | Blocked user; notification to mod |
| 8 | Notification bell | Badge increments on every Phase-4 trigger |
| 9 | Road Manager | Request -> accept/decline; dashboard reflects; audit entry |
| 10 | Admin portal | Each section loads; approvals work |
| 11 | Theme toggle | Day/night flips; gold accent, no purple/red |
| 12 | Mobile (responsive) | Cards collapse; no colored card borders |

## Reporting to me
For each fail: exact step + what you saw (text/error). I take it, fix,
re-build, re-verify, and report the diff — no assumed passes.
