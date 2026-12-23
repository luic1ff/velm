// What an older Velm leaves in the profile of a person and what must not meet a newer one. Used by the installer and, for updates, by Velm.exe.
// Bookmarks, passwords, history, tabs and everything chosen in the settings of Velm stay as they are.
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

static class Tidy
{
    static readonly Encoding Bytes = Encoding.GetEncoding(28591); // every byte stays what it was

    // True: this build meets the profile for the first time, and the engine must not trust what it remembers.
    // The engine compares only its own number, and that stays the same from one Velm to the next.
    public static bool Profile(string root, bool mark)
    {
        string profile = Path.Combine(root, "profile"), done = Path.Combine(profile, "velm-build.json");
        try
        {
            if (!Directory.Exists(profile)) return true;
            string now = File.ReadAllText(Path.Combine(root, "program", "velm.json"));
            if (File.Exists(done) && File.ReadAllText(done) == now) return false;
            // The engine holds this file while it is open. Then nothing here may be touched: the next start will do it.
            string held = Path.Combine(profile, "parent.lock");
            if (File.Exists(held)) using (new FileStream(held, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) { }
            Settings(root, Path.Combine(profile, "prefs.js"));
            // Ready copies, which the engine makes again by itself.
            foreach (string name in new[] { "startupCache", "shader-cache" }) { string folder = Path.Combine(profile, name); if (Directory.Exists(folder)) Directory.Delete(folder, true); }
            File.Delete(Path.Combine(profile, "addonStartup.json.lz4"));
            if (mark) File.WriteAllText(done, now);
        }
        catch (Exception) { } // then it is done at the next start
        return true;
    }

    // The tabs come back at the next start, whatever is chosen in the settings. The engine forgets this by itself.
    public static void TabsOnce(string root)
    {
        string file = Path.Combine(root, "profile", "prefs.js");
        try
        {
            if (!File.Exists(file)) return;
            // Closed at the wish of Windows, the engine notes a restart of the computer, and because of that note it would drop the wish below.
            string next = file + ".velm", text = File.ReadAllText(file, Bytes).Replace("user_pref(\"browser.sessionstore.resuming_after_os_restart\", true);", "");
            File.WriteAllText(next, text + "\nuser_pref(\"browser.sessionstore.resume_session_once\", true);\n", Bytes);
            File.Replace(next, file, null);
        }
        catch (Exception) { }
    }

    // A value written into a profile once is stronger than what a new Velm brings. So the settings that nobody chooses in Velm are taken out, and the new ones count.
    static void Settings(string root, string file)
    {
        string list = Path.Combine(root, "program", "velm-fixed.txt");
        if (!File.Exists(file) || !File.Exists(list)) return;
        var names = new HashSet<string>(File.ReadAllLines(list));
        // Without this one the engine looks at its extensions anew, as after an update of its own.
        names.Add("extensions.lastAppBuildId");
        const string start = "user_pref(\"";
        var kept = new StringBuilder();
        bool changed = false;
        foreach (string line in File.ReadAllText(file, Bytes).Split('\n'))
        {
            int end = line.StartsWith(start, StringComparison.Ordinal) ? line.IndexOf('"', start.Length) : -1;
            if (end > 0 && names.Contains(line.Substring(start.Length, end - start.Length)) && line.TrimEnd('\r').EndsWith(");", StringComparison.Ordinal)) { changed = true; continue; }
            kept.Append(line).Append('\n');
        }
        if (!changed) return;
        kept.Length--; // the last piece had no line end
        string next = file + ".velm";
        File.WriteAllText(next, kept.ToString(), Bytes);
        File.Replace(next, file, null);
    }
}
