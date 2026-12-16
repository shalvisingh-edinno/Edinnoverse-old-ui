#!/usr/bin/env bash
# Production migration runner — called from GitHub Actions staging.yml / production.yml
# Never run this directly in production. It is executed inside a CI job only.
set -euo pipefail

echo "📦 Running Prisma migrate deploy..."
npx prisma migrate deploy --schema prisma/schema.prisma

echo "✅ Migration complete."
