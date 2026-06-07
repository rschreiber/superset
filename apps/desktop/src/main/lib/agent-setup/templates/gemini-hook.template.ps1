{{MARKER}}

$inputText = [Console]::In.ReadToEnd()
$eventType = $null

try {
	$payload = $inputText | ConvertFrom-Json -ErrorAction Stop
	$eventType = $payload.hook_event_name
} catch {}

switch ($eventType) {
	"BeforeAgent" { $eventType = "Start" }
	"AfterAgent" { $eventType = "Stop" }
	"AfterTool" { $eventType = "Start" }
	default {
		Write-Output "{}"
		exit 0
	}
}

Write-Output "{}"

if (-not $env:SUPERSET_TAB_ID) { exit 0 }

$port = if ($env:SUPERSET_PORT) { $env:SUPERSET_PORT } else { "{{DEFAULT_PORT}}" }
$params = @(
	"paneId=$($env:SUPERSET_PANE_ID)",
	"tabId=$($env:SUPERSET_TAB_ID)",
	"workspaceId=$($env:SUPERSET_WORKSPACE_ID)",
	"eventType=$eventType",
	"env=$($env:SUPERSET_ENV)",
	"version=$($env:SUPERSET_HOOK_VERSION)"
)

try {
	$encoded = $params | ForEach-Object {
		$kv = $_ -split "=", 2
		[uri]::EscapeDataString($kv[0]) + "=" + [uri]::EscapeDataString($kv[1])
	}
	$url = "http://127.0.0.1:$port/hook/complete?" + ($encoded -join "&")
	Invoke-WebRequest -Uri $url -Method GET -TimeoutSec 2 | Out-Null
} catch {}

exit 0
