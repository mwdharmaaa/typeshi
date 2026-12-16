APP_NAME := typeshi
VERSION := $(shell node -p "require('./package.json').version")
OUTPUT_DIR := output/deb
DEB_FILE := $(OUTPUT_DIR)/$(APP_NAME)_$(VERSION)_amd64.deb

.PHONY: all clean icons test build package install

all: package

clean:
	@echo "Cleaning generated build artifacts..."
	@rm -rf dist dist-electron dist-linux output test-results

icons:
	@echo "Generating application icons..."
	@python3 scripts/generate_icon.py >/dev/null

test:
	@bash test.sh

package: clean icons
	@echo "Building Debian package $(DEB_FILE) via Docker BuildKit export..."
	@mkdir -p $(OUTPUT_DIR)
	@docker build --target export --output type=local,dest=$(OUTPUT_DIR) .
	@test -f $(DEB_FILE) || (echo "Expected package $(DEB_FILE) was not produced" >&2; exit 1)
	@echo "Built $(DEB_FILE) ($$(du -h $(DEB_FILE) | cut -f1))"

install: package
	@sudo apt-get install -y --reinstall --allow-downgrades ./$(DEB_FILE)
