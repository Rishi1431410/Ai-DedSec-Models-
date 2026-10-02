# DEDSEC AI WORKSPACE - NATIVE GUI CONTROL PANEL
# Local-First Intelligence Workstation

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Set Working Directory safely
$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } elseif ($MyInvocation.MyCommand.Path) { Split-Path -Parent $MyInvocation.MyCommand.Path } else { (Get-Location).Path }
$ProjectRoot = if (Test-Path (Join-Path $ScriptDir "package.json")) { $ScriptDir } else { Split-Path -Parent $ScriptDir }
Set-Location $ProjectRoot

# --- Helper Functions ---
function Get-ServerPid {
    try {
        $conn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
        if ($conn -and $conn.OwningProcess) {
            return $conn.OwningProcess
        }
    } catch {}
    return $null
}

function Stop-ServerProcess {
    param([string]$Source = "User")
    $targetPid = Get-ServerPid
    if ($targetPid) {
        Write-Log "[$Source] Stopping process on Port 3000 (PID: $targetPid)..."
        try {
            cmd.exe /c "taskkill /F /PID $targetPid /T >nul 2>&1"
            Stop-Process -Id $targetPid -Force -ErrorAction SilentlyContinue
            Start-Sleep -Milliseconds 800
            Write-Log "[$Source] Port 3000 successfully freed."
        } catch {
            Write-Log "[$Source] Warning during termination: $_"
        }
    } else {
        Write-Log "[$Source] Server is already stopped. Port 3000 is free."
    }
    Update-StatusUI
}

function Start-ServerProcess {
    $existingPid = Get-ServerPid
    if ($existingPid) {
        Write-Log "[START] Server is ALREADY online on Port 3000 (PID: $existingPid)."
        Open-BrowserApp
        return
    }

    $nextDir = Join-Path $ProjectRoot ".next"
    if (-not (Test-Path $nextDir)) {
        Write-Log "[START] Production build not found. Compiling first..."
        $statusLabel.Text = "COMPILING PRODUCTION BUILD..."
        $statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(245, 158, 11)
        $form.Refresh()
        
        $buildProcess = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run build" -WorkingDirectory $ProjectRoot -Wait -PassThru -NoNewWindow
        if ($buildProcess.ExitCode -ne 0) {
            Write-Log "[ERROR] Production build failed with exit code $($buildProcess.ExitCode)."
            Update-StatusUI
            return
        }
        Write-Log "[BUILD] Production build complete."
    }

    Write-Log "[START] Launching Next.js production server on http://localhost:3000/..."
    $btnStart.Enabled = $false
    $btnRestart.Enabled = $false
    $statusLabel.Text = "STARTING SERVER..."
    $statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(0, 240, 255)
    $form.Refresh()

    Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm start" -WorkingDirectory $ProjectRoot -WindowStyle Hidden

    $attempts = 0
    $maxAttempts = 15
    while ($attempts -lt $maxAttempts) {
        Start-Sleep -Seconds 1
        $attempts++
        $activePid = Get-ServerPid
        if ($activePid) {
            Write-Log "[START] Server is ONLINE on http://localhost:3000/ (PID: $activePid)."
            Update-StatusUI
            Open-BrowserApp
            return
        }
        Write-Log "[START] Waiting for server to initialize ($attempts/$maxAttempts)..."
    }

    Write-Log "[WARNING] Server took longer than expected to bind Port 3000."
    Update-StatusUI
}

function Restart-ServerProcess {
    Write-Log "[RESTART] Initiating server restart sequence..."
    $btnStart.Enabled = $false
    $btnRestart.Enabled = $false
    $statusLabel.Text = "RESTARTING SERVER..."
    $statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(245, 158, 11)
    $form.Refresh()

    Stop-ServerProcess -Source "RESTART"
    Start-Sleep -Seconds 1
    Start-ServerProcess
}

function Open-BrowserApp {
    Write-Log "[BROWSER] Launching http://localhost:3000 in default browser..."
    Start-Process "http://localhost:3000"
}

function Write-Log {
    param([string]$Message)
    $timestamp = (Get-Date).ToString("HH:mm:ss")
    $logBox.AppendText("[$timestamp] $Message`r`n")
    $logBox.SelectionStart = $logBox.TextLength
    $logBox.ScrollToCaret()
}

function Update-StatusUI {
    $activePid = Get-ServerPid
    if ($activePid) {
        $statusDot.ForeColor = [System.Drawing.Color]::FromArgb(16, 185, 129)
        $statusDot.Text = "[ONLINE]"
        $statusLabel.Text = "RUNNING ON PORT 3000 (PID: $activePid)"
        $statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(16, 185, 129)
        $urlLink.Text = "http://localhost:3000/"
        $urlLink.Enabled = $true
        $btnStart.Enabled = $true
        $btnRestart.Enabled = $true
        $btnStop.Enabled = $true
        $btnOpen.Enabled = $true
    } else {
        $statusDot.ForeColor = [System.Drawing.Color]::FromArgb(239, 68, 68)
        $statusDot.Text = "[OFFLINE]"
        $statusLabel.Text = "SERVER STOPPED"
        $statusLabel.ForeColor = [System.Drawing.Color]::FromArgb(156, 163, 175)
        $urlLink.Text = "http://localhost:3000/ (Offline)"
        $urlLink.Enabled = $false
        $btnStart.Enabled = $true
        $btnRestart.Enabled = $false
        $btnStop.Enabled = $false
        $btnOpen.Enabled = $false
    }
}

# --- GUI Window Definition ---
$form = New-Object System.Windows.Forms.Form
$form.Text = "DEDSEC AI WORKSPACE - Server Control Panel"
$form.Size = New-Object System.Drawing.Size(560, 620)
$form.StartPosition = "CenterScreen"
$form.BackColor = [System.Drawing.Color]::FromArgb(14, 17, 23)
$form.ForeColor = [System.Drawing.Color]::White
$form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedSingle
$form.MaximizeBox = $false

# Header Panel
$headerPanel = New-Object System.Windows.Forms.Panel
$headerPanel.Location = New-Object System.Drawing.Point(0, 0)
$headerPanel.Size = New-Object System.Drawing.Size(560, 95)
$headerPanel.BackColor = [System.Drawing.Color]::FromArgb(20, 24, 33)
$form.Controls.Add($headerPanel)

$titleLabel = New-Object System.Windows.Forms.Label
$titleLabel.Text = "DEDSEC AI WORKSPACE"
$titleLabel.Font = New-Object System.Drawing.Font("Impact", 20, [System.Drawing.FontStyle]::Bold)
$titleLabel.ForeColor = [System.Drawing.Color]::FromArgb(0, 240, 255)
$titleLabel.Location = New-Object System.Drawing.Point(24, 18)
$titleLabel.Size = New-Object System.Drawing.Size(500, 36)
$headerPanel.Controls.Add($titleLabel)

$subLabel = New-Object System.Windows.Forms.Label
$subLabel.Text = "Local-First Intelligence Workstation - Server Manager"
$subLabel.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)
$subLabel.ForeColor = [System.Drawing.Color]::FromArgb(148, 163, 184)
$subLabel.Location = New-Object System.Drawing.Point(26, 56)
$subLabel.Size = New-Object System.Drawing.Size(500, 22)
$headerPanel.Controls.Add($subLabel)

# Status Section Panel
$statusPanel = New-Object System.Windows.Forms.Panel
$statusPanel.Location = New-Object System.Drawing.Point(24, 110)
$statusPanel.Size = New-Object System.Drawing.Size(500, 65)
$statusPanel.BackColor = [System.Drawing.Color]::FromArgb(22, 27, 38)
$form.Controls.Add($statusPanel)

$statusDot = New-Object System.Windows.Forms.Label
$statusDot.Location = New-Object System.Drawing.Point(16, 14)
$statusDot.Size = New-Object System.Drawing.Size(95, 20)
$statusDot.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
$statusPanel.Controls.Add($statusDot)

$statusLabel = New-Object System.Windows.Forms.Label
$statusLabel.Location = New-Object System.Drawing.Point(115, 14)
$statusLabel.Size = New-Object System.Drawing.Size(370, 20)
$statusLabel.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
$statusPanel.Controls.Add($statusLabel)

$urlLink = New-Object System.Windows.Forms.LinkLabel
$urlLink.Text = "http://localhost:3000/"
$urlLink.Location = New-Object System.Drawing.Point(16, 38)
$urlLink.Size = New-Object System.Drawing.Size(460, 20)
$urlLink.Font = New-Object System.Drawing.Font("Segoe UI", 9)
$urlLink.LinkColor = [System.Drawing.Color]::FromArgb(56, 189, 248)
$urlLink.Add_Click({ Open-BrowserApp })
$statusPanel.Controls.Add($urlLink)

# --- Button Grid ---
# 1. START Button (Green)
$btnStart = New-Object System.Windows.Forms.Button
$btnStart.Text = ">> START DEDSEC WEBSITE"
$btnStart.Font = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Bold)
$btnStart.Location = New-Object System.Drawing.Point(24, 190)
$btnStart.Size = New-Object System.Drawing.Size(240, 52)
$btnStart.BackColor = [System.Drawing.Color]::FromArgb(16, 185, 129)
$btnStart.ForeColor = [System.Drawing.Color]::FromArgb(10, 10, 10)
$btnStart.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$btnStart.FlatAppearance.BorderSize = 0
$btnStart.Cursor = [System.Windows.Forms.Cursors]::Hand
$btnStart.Add_Click({ Start-ServerProcess })
$form.Controls.Add($btnStart)

# 2. RESTART Button (Blue)
$btnRestart = New-Object System.Windows.Forms.Button
$btnRestart.Text = "[R] RESTART SERVER"
$btnRestart.Font = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Bold)
$btnRestart.Location = New-Object System.Drawing.Point(284, 190)
$btnRestart.Size = New-Object System.Drawing.Size(240, 52)
$btnRestart.BackColor = [System.Drawing.Color]::FromArgb(37, 99, 235)
$btnRestart.ForeColor = [System.Drawing.Color]::White
$btnRestart.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$btnRestart.FlatAppearance.BorderSize = 0
$btnRestart.Cursor = [System.Windows.Forms.Cursors]::Hand
$btnRestart.Add_Click({ Restart-ServerProcess })
$form.Controls.Add($btnRestart)

# 3. STOP Button (Red)
$btnStop = New-Object System.Windows.Forms.Button
$btnStop.Text = "[X] STOP SERVER"
$btnStop.Font = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Bold)
$btnStop.Location = New-Object System.Drawing.Point(24, 254)
$btnStop.Size = New-Object System.Drawing.Size(240, 48)
$btnStop.BackColor = [System.Drawing.Color]::FromArgb(239, 68, 68)
$btnStop.ForeColor = [System.Drawing.Color]::White
$btnStop.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$btnStop.FlatAppearance.BorderSize = 0
$btnStop.Cursor = [System.Windows.Forms.Cursors]::Hand
$btnStop.Add_Click({ Stop-ServerProcess -Source "BUTTON" })
$form.Controls.Add($btnStop)

# 4. OPEN BROWSER Button (Cyan)
$btnOpen = New-Object System.Windows.Forms.Button
$btnOpen.Text = "[W] OPEN IN BROWSER"
$btnOpen.Font = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Bold)
$btnOpen.Location = New-Object System.Drawing.Point(284, 254)
$btnOpen.Size = New-Object System.Drawing.Size(240, 48)
$btnOpen.BackColor = [System.Drawing.Color]::FromArgb(20, 184, 166)
$btnOpen.ForeColor = [System.Drawing.Color]::FromArgb(10, 10, 10)
$btnOpen.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
$btnOpen.FlatAppearance.BorderSize = 0
$btnOpen.Cursor = [System.Windows.Forms.Cursors]::Hand
$btnOpen.Add_Click({ Open-BrowserApp })
$form.Controls.Add($btnOpen)

# Live Activity Log Label
$logLabel = New-Object System.Windows.Forms.Label
$logLabel.Text = "LIVE ACTIVITY LOG"
$logLabel.Font = New-Object System.Drawing.Font("Segoe UI", 8.5, [System.Drawing.FontStyle]::Bold)
$logLabel.ForeColor = [System.Drawing.Color]::FromArgb(100, 116, 139)
$logLabel.Location = New-Object System.Drawing.Point(24, 318)
$logLabel.Size = New-Object System.Drawing.Size(200, 18)
$form.Controls.Add($logLabel)

# Live Activity Log Box
$logBox = New-Object System.Windows.Forms.TextBox
$logBox.Location = New-Object System.Drawing.Point(24, 340)
$logBox.Size = New-Object System.Drawing.Size(500, 215)
$logBox.Multiline = $true
$logBox.ReadOnly = $true
$logBox.ScrollBars = [System.Windows.Forms.ScrollBars]::Vertical
$logBox.BackColor = [System.Drawing.Color]::FromArgb(10, 12, 16)
$logBox.ForeColor = [System.Drawing.Color]::FromArgb(56, 189, 248)
$logBox.Font = New-Object System.Drawing.Font("Consolas", 9)
$logBox.BorderStyle = [System.Windows.Forms.BorderStyle]::FixedSingle
$form.Controls.Add($logBox)

# Auto-Refresh Timer (Checks status every 3 seconds)
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 3000
$timer.Add_Tick({ Update-StatusUI })
$timer.Start()

$form.Add_FormClosing({
    $timer.Stop()
})

# Initial Startup
Write-Log "DEDSEC AI Workstation GUI Control Panel initialized."
Write-Log "Root Directory: $ProjectRoot"
Update-StatusUI

[void]$form.ShowDialog()
