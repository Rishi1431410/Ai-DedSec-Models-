using System;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.IO;

namespace DedSecAI {
    public class LauncherForm : Form {
        public LauncherForm() {
            this.Text = "DedSec AI - Sovereign Operating System";
            this.Width = 580;
            this.Height = 440;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.BackColor = Color.FromArgb(12, 14, 18);
            this.ForeColor = Color.White;

            Label titleLabel = new Label();
            titleLabel.Text = "DEDSEC AI SOVEREIGN CLIENT";
            titleLabel.Font = new Font("Segoe UI", 16, FontStyle.Bold);
            titleLabel.ForeColor = Color.FromArgb(6, 182, 212);
            titleLabel.Location = new Point(32, 28);
            titleLabel.AutoSize = true;
            this.Controls.Add(titleLabel);

            Label descLabel = new Label();
            descLabel.Text = "Local-First Hybrid AI Workstation | Release v1.0.0";
            descLabel.Font = new Font("Segoe UI", 10);
            descLabel.ForeColor = Color.FromArgb(156, 163, 175);
            descLabel.Location = new Point(34, 65);
            descLabel.AutoSize = true;
            this.Controls.Add(descLabel);

            Panel card = new Panel();
            card.BackColor = Color.FromArgb(19, 23, 31);
            card.Location = new Point(32, 105);
            card.Size = new Size(500, 170);
            this.Controls.Add(card);

            Label cardTitle = new Label();
            cardTitle.Text = "Hardware and Neural Gateway Status: READY";
            cardTitle.Font = new Font("Segoe UI", 10, FontStyle.Bold);
            cardTitle.ForeColor = Color.FromArgb(52, 211, 153);
            cardTitle.Location = new Point(16, 16);
            cardTitle.AutoSize = true;
            card.Controls.Add(cardTitle);

            Label cardText = new Label();
            cardText.Text = "• 100% Sovereign Air-Gapped Local Inference Engine\n• Multi-Model Battle Arena and Dynamic Compression\n• Autonomous Agent Tooling and Encrypted Memory Vault\n• Universal Cloud API Gateway (Gemini, Claude, GPT, Ollama)";
            cardText.Font = new Font("Segoe UI", 9);
            cardText.ForeColor = Color.FromArgb(209, 213, 219);
            cardText.Location = new Point(16, 45);
            cardText.Size = new Size(470, 75);
            card.Controls.Add(cardText);

            Label urlLabel = new Label();
            urlLabel.Text = "Connected Endpoint: http://localhost:3000";
            urlLabel.Font = new Font("Consolas", 9);
            urlLabel.ForeColor = Color.FromArgb(56, 189, 248);
            urlLabel.Location = new Point(16, 135);
            urlLabel.AutoSize = true;
            card.Controls.Add(urlLabel);

            Button launchBtn = new Button();
            launchBtn.Text = "Launch Sovereign Workstation";
            launchBtn.Font = new Font("Segoe UI", 11, FontStyle.Bold);
            launchBtn.BackColor = Color.FromArgb(6, 182, 212);
            launchBtn.ForeColor = Color.Black;
            launchBtn.FlatStyle = FlatStyle.Flat;
            launchBtn.FlatAppearance.BorderSize = 0;
            launchBtn.Location = new Point(32, 300);
            launchBtn.Size = new Size(500, 50);
            launchBtn.Cursor = Cursors.Hand;
            launchBtn.Click += (s, e) => {
                try {
                    string target = "http://localhost:3000";
                    bool launched = false;

                    // 1. Try launching Edge in dedicated app mode
                    string edgePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe";
                    if (File.Exists(edgePath)) {
                        Process.Start(edgePath, "--app=" + target);
                        launched = true;
                    }
                    if (!launched) {
                        string edge64 = @"C:\Program Files\Microsoft\Edge\Application\msedge.exe";
                        if (File.Exists(edge64)) {
                            Process.Start(edge64, "--app=" + target);
                            launched = true;
                        }
                    }

                    // 2. Try Chrome in app mode
                    if (!launched) {
                        string chromePath = @"C:\Program Files\Google\Chrome\Application\chrome.exe";
                        if (File.Exists(chromePath)) {
                            Process.Start(chromePath, "--app=" + target);
                            launched = true;
                        }
                    }
                    if (!launched) {
                        string chrome86 = @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe";
                        if (File.Exists(chrome86)) {
                            Process.Start(chrome86, "--app=" + target);
                            launched = true;
                        }
                    }

                    // 3. Fallback to default browser
                    if (!launched) {
                        Process.Start(new ProcessStartInfo {
                            FileName = target,
                            UseShellExecute = true
                        });
                    }
                    this.Close();
                } catch (Exception ex) {
                    MessageBox.Show("Unable to connect to DedSec runtime: " + ex.Message, "DedSec AI Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
            };
            this.Controls.Add(launchBtn);

            Label footerLabel = new Label();
            footerLabel.Text = "Encrypted Sovereign Build • DedSec Foundation 2026";
            footerLabel.Font = new Font("Segoe UI", 8);
            footerLabel.ForeColor = Color.FromArgb(107, 114, 128);
            footerLabel.Location = new Point(140, 365);
            footerLabel.AutoSize = true;
            this.Controls.Add(footerLabel);
        }

        [STAThread]
        static void Main() {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new LauncherForm());
        }
    }
}
