// Velm.exe: opens the program with its own profile. Without it the engine would look for a profile in the folder of Firefox.
//   -osint -url <address>   a link from another program (Browser.cs)     -tell   Windows learns that Velm is a browser     -default   and opens its settings for that
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text;

[assembly: AssemblyTitle("Velm")]
[assembly: AssemblyProduct("Velm")]

static class Launcher
{
    // The way Windows takes a line apart: slashes count only before a quote.
    static string Quote(string text)
    {
        var line = new StringBuilder("\"");
        int slashes = 0;
        foreach (char c in text)
        {
            if (c == '\\') { slashes++; continue; }
            line.Append('\\', c == '"' ? slashes * 2 + 1 : slashes).Append(c);
            slashes = 0;
        }
        return line.Append('\\', slashes * 2).Append('"').ToString();
    }

    [STAThread]
    static int Main(string[] args)
    {
        string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\'), profile = Path.Combine(root, "profile");
        try
        {
            if (args.Length == 1 && (args[0] == "-tell" || args[0] == "-default"))
            {
                Browser.Tell(root);
                if (args[0] == "-default") Process.Start(new ProcessStartInfo("ms-settings:defaultapps?registeredAppUser=Velm") { UseShellExecute = true });
                return 0;
            }
            if (Array.IndexOf(args, "-osint") >= 0)
            {
                string address = Browser.Address(args);
                if (address == null) return 1;
                args = new[] { "-url", address };
            }
            Directory.CreateDirectory(profile);
            var line = new StringBuilder("-profile " + Quote(profile));
            if (Tidy.Profile(root, true)) line.Append(" -purgecaches");
            foreach (string arg in args) line.Append(' ').Append(Quote(arg));
            Process.Start(new ProcessStartInfo(Path.Combine(root, "program", "velm.exe"), line.ToString()) { UseShellExecute = false, WorkingDirectory = root });
            return 0;
        }
        catch (Exception error)
        {
            System.Windows.Forms.MessageBox.Show(error.Message, "Velm");
            return 1;
        }
    }
}
