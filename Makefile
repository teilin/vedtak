.PHONY: help install dev build preview data data-download data-ssb data-lovdata og-image clean

LOVDATA := https://api.lovdata.no/v1/publicData/get

help: ## Show available targets
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-14s %s\n", $$1, $$2}'

node_modules: package.json
	npm install
	@touch node_modules

install: node_modules ## Install npm dependencies

dev: node_modules ## Start dev server on http://localhost:5173
	npm run dev

build: node_modules ## Build the static site into dist/
	npm run build

preview: build ## Serve the built site on http://localhost:4173
	npm run preview

data: data-ssb data-download data-lovdata ## Fetch all data again and regenerate public/data/*.json

data-ssb: ## Fetch SSB tables into public/data/
	node scripts/fetch-ssb.mjs

data-download: ## Download Lovdata's current laws and regulations into data-raw/
	mkdir -p data-raw
	curl -fsSL -o data-raw/gjeldende-lover.tar.bz2 $(LOVDATA)/gjeldende-lover.tar.bz2
	curl -fsSL -o data-raw/gjeldende-sentrale-forskrifter.tar.bz2 $(LOVDATA)/gjeldende-sentrale-forskrifter.tar.bz2

data-lovdata: ## Count rules and verify the hall of fame from data-raw/
	node scripts/lovdata.mjs

og-image: node_modules ## Regenerate public/og-image.png and apple-touch-icon.png (needs Chromium)
	node scripts/og-image.mjs

clean: ## Remove build output and dependencies
	rm -rf dist dist-ssr node_modules
