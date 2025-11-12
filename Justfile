# ============================================================================
# Justfile - File Compressor Backend
# Docker + pnpm Development
# ============================================================================

default:
    @just --list

# ====================
# 🚀 DEVELOPMENT
# ====================

# Start development environment
dev:
    @echo "🚀 Starting development environment..."
    docker compose up -d
    @echo "✅ API started at http://localhost:8000"
    @just logs

# Start with build
dev-build:
    @echo "🔨 Building and starting..."
    docker compose up -d --build
    @just logs

# Stop development
dev-stop:
    @echo "⏹️  Stopping..."
    docker compose stop

# Restart
dev-restart:
    @echo "🔄 Restarting..."
    docker compose restart
    @just logs

# ====================
# 📦 PNPM
# ====================

# Install dependencies
install:
    @echo "📦 Installing dependencies..."
    docker compose exec api pnpm install

# Add package
add package:
    @echo "➕ Adding {{package}}..."
    docker compose exec api pnpm add {{package}}

# Add dev package
add-dev package:
    @echo "➕ Adding {{package}} as dev..."
    docker compose exec api pnpm add -D {{package}}

# Remove package
remove package:
    @echo "➖ Removing {{package}}..."
    docker compose exec api pnpm remove {{package}}

# ====================
# 📝 LOGS
# ====================

# Show logs
logs:
    docker compose logs -f api

# Show last 50 lines
logs-tail:
    docker compose logs --tail=50 api

# ====================
# 🐳 CONTAINER
# ====================

# Container status
status:
    docker compose ps

# Shell into container
shell:
    docker compose exec api sh

# ====================
# 🏥 HEALTH
# ====================

# Check health
health:
    @echo "🏥 Checking API health..."
    @curl -s http://localhost:8000 || echo "❌ API not responding"

# Ping API
ping:
    @curl -s http://localhost:8000 || echo "❌ API not responding"

# ====================
# ☢️ CLEAN
# ====================

# Remove everything
nuclear:
    @echo "☢️  Destroying everything..."
    @echo "Press Ctrl+C in 3 seconds to cancel..."
    @sleep 3
    docker compose down -v --remove-orphans
    @echo "💥 Done!"

# Reset and start fresh
reset:
    @just nuclear
    @just dev-build

# ====================
# 🚀 QUICKSTART
# ====================

# Complete quickstart
quickstart:
    @echo "╔═════════════════════════════════════════╗"
    @echo "║    🚀 FILE COMPRESSOR - QUICKSTART     ║"
    @echo "╚═════════════════════════════════════════╝"
    @echo ""
    @echo "🔨 Building..."
    docker compose up -d --build
    @echo ""
    @echo "⏳ Waiting for API..."
    @sleep 10
    @echo ""
    @echo "╔═════════════════════════════════════════╗"
    @echo "║         🎉 READY! 🎉                   ║"
    @echo "╚═════════════════════════════════════════╝"
    @echo ""
    @echo "🌐 API: http://localhost:8000"
    @echo ""
    @echo "🔥 Commands:"
    @echo "   just logs    - View logs"
    @echo "   just shell   - Enter container"
    @echo "   just health  - Check health"
    @echo ""

# ====================
# 📚 ALIASES
# ====================

alias up := dev
alias down := dev-stop
alias restart := dev-restart
alias log := logs
alias sh := shell
alias ps := status
alias start := quickstart