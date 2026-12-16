#!/usr/bin/env bash
# ==============================================================================
# Typeshi Automated Installation Pipeline (mirrors CamFX and Commanda)
# Test, build .deb via Docker BuildKit export, purge old version, install.
# ==============================================================================

set -euo pipefail

COLOR_RESET="\033[0m"
COLOR_BOLD="\033[1m"
COLOR_CYAN="\033[36m"
COLOR_GREEN="\033[32m"
COLOR_YELLOW="\033[33m"
COLOR_RED="\033[31m"
COLOR_BLUE="\033[34m"

log_step() { echo -e "${COLOR_BOLD}${COLOR_CYAN}[STEP]${COLOR_RESET} $1"; }
log_info() { echo -e "${COLOR_BLUE}[INFO]${COLOR_RESET} $1"; }
log_warn() { echo -e "${COLOR_YELLOW}[WARN]${COLOR_RESET} $1"; }
log_success() { echo -e "${COLOR_BOLD}${COLOR_GREEN}[SUCCESS]${COLOR_RESET} $1"; }
log_error() { echo -e "${COLOR_BOLD}${COLOR_RED}[ERROR]${COLOR_RESET} $1" >&2; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

MODE="${1:-install}"

echo -e "${COLOR_BOLD}==============================================================================${COLOR_RESET}"
echo -e "${COLOR_BOLD}                   TYPESHI AUTOMATED INSTALLATION PIPELINE                    ${COLOR_RESET}"
echo -e "${COLOR_BOLD}==============================================================================${COLOR_RESET}"

log_step "Verifying system prerequisites..."
for cmd in docker make dpkg dpkg-deb; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
        log_error "Required dependency '$cmd' is not installed."
        exit 1
    fi
done

APP_VERSION="$(node -p "require('./package.json').version")"
log_info "Application : typeshi (v${APP_VERSION})"

if [ "$MODE" = "--package-only" ]; then
    log_step "Skipping tests (--package-only)."
elif [ "$MODE" = "--skip-tests" ]; then
    log_step "Skipping tests (--skip-tests)."
else
    log_step "Running containerized unit and Electron e2e tests..."
    bash test.sh
    log_info "All tests passed."
fi

log_step "Building Debian (.deb) package via Docker BuildKit export..."
make package

DEB_FILE="output/deb/typeshi_${APP_VERSION}_amd64.deb"
if [ ! -f "$DEB_FILE" ]; then
    log_error "Failed to locate generated .deb package at ${DEB_FILE}"
    exit 1
fi
chmod 644 "$DEB_FILE"
log_info "Debian package created: $DEB_FILE ($(du -h "$DEB_FILE" | cut -f1))"

if [ "$MODE" = "--package-only" ]; then
    log_success "Typeshi package ready at ./${DEB_FILE}"
    exit 0
fi

log_step "Acquiring sudo privileges for system installation..."
if [ "$EUID" -ne 0 ]; then
    if [ -n "${SUDO_PASS:-}" ]; then
        echo "$SUDO_PASS" | sudo -S -v 2>/dev/null || sudo -v
        unset SUDO_PASS 2>/dev/null || true
    else
        sudo -v
    fi
fi

if dpkg -s typeshi >/dev/null 2>&1; then
    log_warn "Purging previous installation of typeshi..."
    sudo apt-get purge -y typeshi >/dev/null 2>&1 || sudo dpkg -P typeshi || true
fi

log_step "Installing $(basename "$DEB_FILE")..."
sudo apt-get install -y --reinstall --allow-downgrades "./${DEB_FILE}"

echo ""
echo -e "${COLOR_BOLD}==============================================================================${COLOR_RESET}"
log_success "Typeshi v${APP_VERSION} installed! Launch with:"
echo -e "  ${COLOR_CYAN}typeshi${COLOR_RESET}                 (Launch Typeshi desktop studio)"
echo -e "  ${COLOR_CYAN}typeshi --help${COLOR_RESET}          (CLI options)"
echo -e "  ${COLOR_CYAN}typeshi ~/my-project${COLOR_RESET}    (Open a workspace immediately)"
echo -e "${COLOR_BOLD}==============================================================================${COLOR_RESET}"
