{{MARKER}}

$inputText = if ($args.Count -gt 0) { $args[0] } else { [Console]::In.ReadToEnd() }

$eventType = $null
$hookSessionId = $null
$resourceId = $null

try {
	$payload = $inputText | ConvertFrom-Json -ErrorAction Stop
	$hookSessionId = $payload.session_id
	$resourceId = if ($payload.resourceId) { $payload.resourceId } else { $payload.resource_id }
	$eventType = $payload.hook_event_name
	if (-not $eventType) {
		switch ($payload.type) {
			"agent-turn-complete" { $eventType = "Stop" }
			"task_complete" { $eventType = "Stop" }
			"task_started" { $eventType = "Start" }
			"exec_approval_request" { $eventType = "PermissionRequest" }
			"apply_patch_approval_request" { $eventType = "PermissionRequest" }
			"request_user_input" { $eventType = "PermissionRequest" }
		}
	}
} catch {}

if ($eventType -eq "UserPromptSubmit") { $eventType = "Start" }
if (-not $eventType) { exit 0 }

$sessionId = if ($resourceId) { $resourceId } else { $hookSessionId }
$port = if ($env:SUPERSET_PORT) { $env:SUPERSET_PORT } else { "{{DEFAULT_PORT}}" }

if ($env:SUPERSET_HOST_AGENT_HOOK_URL) {
	if (-not $env:SUPERSET_TERMINAL_ID) { exit 0 }
	$body = @{ json = @{ terminalId = $env:SUPERSET_TERMINAL_ID; eventType = $eventType } } | ConvertTo-Json -Compress
	try {
		$resp = Invoke-WebRequest -Uri $env:SUPERSET_HOST_AGENT_HOOK_URL -Method POST -ContentType "application/json" -Body $body -TimeoutSec 5
		if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 300) { exit 0 }
	} catch {}
} else {
	if (-not $env:SUPERSET_TAB_ID -and -not $sessionId) { exit 0 }
}

$params = @(
	"paneId=$($env:SUPERSET_PANE_ID)",
	"tabId=$($env:SUPERSET_TAB_ID)",
	"workspaceId=$($env:SUPERSET_WORKSPACE_ID)",
	"sessionId=$sessionId",
	"hookSessionId=$hookSessionId",
	"resourceId=$resourceId",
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
