<script setup lang="ts">
import { computed, ref } from "vue"
import { useFontStore } from "../../stores/fontStore"

interface BundledFont {
	label: string
	value: string
	url: string
}

type FontSource = "bundled" | "file"

const bundledFontFiles = import.meta.glob("../assets/fonts/*.mcm", {
	eager: true,
	query: "?url",
	import: "default"
}) as Record<string, string>

const bundledFonts: BundledFont[] = Object.entries(bundledFontFiles)
	.map(([path, url]) => {
		const filename =
			path
				.split("/")
				.pop()
				?.replace(/\.mcm$/i, "") ?? path
		const label = filename
			.split("_")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ")

		return { label, value: filename, url }
	})
	.sort((a, b) => a.label.localeCompare(b.label))

const file = ref<File | null>(null)
const selectedBundledFont = ref<string | undefined>()
const loadedFontName = ref<string | null>(null)
const loadingSource = ref<FontSource | null>(null)
const isLoading = computed(() => loadingSource.value !== null)
const error = ref<string | null>(null)

// Get the font store
const fontStore = useFontStore()

function handleFileChange(event: Event) {
	const input = event.target as HTMLInputElement
	if (input.files && input.files.length > 0) {
		file.value = input.files[0] as File
		// Clear any previous errors when selecting a new file
		error.value = null
		console.log("📂 Font File selected:", file.value)
	}
}

async function loadFont(
	loadContent: () => Promise<string>,
	sourceName: string,
	source: FontSource
) {
	error.value = null
	loadingSource.value = source

	try {
		const fileContent = await loadContent()
		const response = await fetch("/api/mcm-to-json", {
			method: "POST",
			headers: {
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ mcmContent: fileContent })
		})

		const result = await response.json()

		if (!result.success) {
			const errorMsg = result.error || "Failed to process MCM file"
			error.value = errorMsg
			fontStore.setError(errorMsg)
			return
		}
		console.log("📂 File parsed successfully")
		// Store the result in the Pinia store
		fontStore.setFontData(result.data)
		fontStore.setTiming(result.timing)
		loadedFontName.value = sourceName
		console.log("📄 Font data loaded:", result.data)
		console.log("⏱️ Timing:", result.timing)
	} catch (err) {
		const errorMessage =
			err instanceof Error ? err.message : "Unknown error occurred"
		error.value = errorMessage
		fontStore.setError(errorMessage)
	} finally {
		loadingSource.value = null
	}
}

async function readFileAndPostToApi() {
	if (!file.value) {
		error.value = "No file selected"
		fontStore.setError("No file selected")
		return
	}

	if (!file.value.name.toLowerCase().endsWith(".mcm")) {
		error.value = "Selected file must be an MCM file"
		fontStore.setError("Selected file must be an MCM file")
		return
	}

	console.log("📂 Begin parsing uploaded file")
	const selectedFile = file.value
	await loadFont(() => selectedFile.text(), selectedFile.name, "file")
}

async function loadBundledFont(fontValue: string | undefined) {
	const bundledFont = bundledFonts.find((font) => font.value === fontValue)

	if (!bundledFont) {
		error.value = "No bundled font selected"
		fontStore.setError("No bundled font selected")
		return
	}

	console.log("📂 Loading bundled font:", bundledFont.label)
	await loadFont(
		async () => {
			const response = await fetch(bundledFont.url)
			if (!response.ok) {
				throw new Error(`Failed to load ${bundledFont.label}`)
			}

			return response.text()
		},
		bundledFont.label,
		"bundled"
	)
}
</script>

<template>
	<div class="w-full">
		<div
			class="flex p-2 w-full flex-wrap items-center justify-between bg-neutral-900 rounded-lg gap-2"
		>
			<div class="flex gap-4 items-center px-2">
				<img src="/favicon.svg" alt="OSD Font Editor" class="w-8 h-8" />
				<div class="flex gap-2 flex-wrap items-center">
					<USelect
						v-model="selectedBundledFont"
						:items="bundledFonts"
						placeholder="Choose Default"
						icon="i-lucide-library"
						class="w-48"
						:loading="loadingSource === 'bundled'"
						:disabled="isLoading"
						@update:model-value="loadBundledFont"
					/>
					<span class="px-1 text-xs text-neutral-500">or</span>
					<UInput
						icon="i-lucide-folder-open"
						variant="soft"
						type="file"
						accept=".mcm"
						:ui="{
							base: 'file:mr-2 file:bg-primary-400 file:cursor-pointer file:text-inverted file:py-1 file:px-2 file:rounded-md',
							leadingIcon: 'text-primary-400'
						}"
						@change="handleFileChange"
					/>
					<UButton
						icon="i-lucide-book-check"
						variant="solid"
						:loading="loadingSource === 'file'"
						:disabled="!file || isLoading"
						@click="readFileAndPostToApi"
					>
						Read file
					</UButton>

					<!-- Export button when font data is loaded -->
					<template v-if="fontStore.hasData">
						<FontExporter />
					</template>

					<div class="flex flex-col">
						<div v-if="error" class="text-red-500">{{ error }}</div>
						<div
							v-if="loadedFontName && !error"
							class="text-lime-400 font-mono text-xs"
						>
							Loaded: {{ loadedFontName }}
						</div>
						<div
							v-if="fontStore.hasData"
							class="text-sky-400 font-mono text-xs"
						>
							Loaded {{ fontStore.characterCount }} characters
						</div>
					</div>
				</div>
			</div>
			<div class="flex gap-2 items-center">
				<UButton
					icon="i-lucide-heart-plus"
					variant="soft"
					to="https://ko-fi.com/vitroid"
					target="_blank"
					rel="noopener noreferrer"
				>
					Support
				</UButton>
				<UButton
					icon="i-lucide-github"
					variant="soft"
					to="https://github.com/VitroidFPV/font-editor"
					target="_blank"
					rel="noopener noreferrer"
				>
					Source
				</UButton>
			</div>
		</div>
	</div>
</template>
