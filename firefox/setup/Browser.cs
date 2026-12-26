// Tells Windows that Velm is a browser: then it is in the list of programs for links. Only for this person, without administrator rights.
// Which program really opens links is chosen by the person in the settings of Windows, no program may do it by itself.
using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using Microsoft.Win32;

static class Browser
{
    const string APP = @"Software\Clients\StartMenuInternet\Velm", CLASSES = @"Software\Classes\", LIST = @"Software\RegisteredApplications", ID = "Velm.Browser";
    static readonly string[] Files = { ".htm", ".html", ".shtml", ".xht", ".xhtml", ".svg", ".pdf" };

    static void Set(string path, string name, string value)
    {
        using (RegistryKey key = Registry.CurrentUser.CreateSubKey(path)) if (key.GetValue(name) as string != value) key.SetValue(name, value);
    }

    public static void Tell(string root)
    {
        string exe = Path.Combine(root, "Velm.exe"), icon = exe + ",0", able = APP + @"\Capabilities";
        foreach (var kind in new Dictionary<string, string> { { "VelmURL", "Velm URL" }, { "VelmHTML", "Velm Document" } })
        {
            string path = CLASSES + kind.Key;
            Set(path, "", kind.Value);
            Set(path, "FriendlyTypeName", kind.Value);
            if (kind.Key == "VelmURL") Set(path, "URL Protocol", "");
            Set(path + @"\DefaultIcon", "", icon);
            Set(path + @"\Application", "ApplicationName", "Velm");
            Set(path + @"\Application", "ApplicationIcon", icon);
            Set(path + @"\Application", "AppUserModelId", ID);
            Set(path + @"\shell\open\command", "", "\"" + exe + "\" -osint -url \"%1\"");
        }
        Set(APP, "", "Velm");
        Set(APP + @"\DefaultIcon", "", icon);
        Set(APP + @"\shell\open\command", "", "\"" + exe + "\"");
        Set(able, "ApplicationName", "Velm");
        Set(able, "ApplicationDescription", "Velm");
        Set(able, "ApplicationIcon", icon);
        Set(able + @"\StartMenu", "StartMenuInternet", "Velm");
        foreach (string name in new[] { "http", "https" }) Set(able + @"\URLAssociations", name, "VelmURL");
        foreach (string name in Files)
        {
            Set(able + @"\FileAssociations", name, "VelmHTML");
            Set(CLASSES + name + @"\OpenWithProgids", "VelmHTML", "");
        }
        Set(LIST, "Velm", able);
        SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero); // the list is read again
    }

    // Only what stands above.
    public static void Forget()
    {
        foreach (string name in Files) using (RegistryKey key = Registry.CurrentUser.OpenSubKey(CLASSES + name + @"\OpenWithProgids", true)) if (key != null) key.DeleteValue("VelmHTML", false);
        foreach (string name in new[] { "VelmURL", "VelmHTML" }) Registry.CurrentUser.DeleteSubKeyTree(CLASSES + name, false);
        using (RegistryKey key = Registry.CurrentUser.OpenSubKey(LIST, true)) if (key != null) key.DeleteValue("Velm", false);
        Registry.CurrentUser.DeleteSubKeyTree(APP, false);
        SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero);
    }

    // What a link from another program may bring: one address of a site or one file which is there. Everything else could be orders for the engine.
    public static string Address(string[] args)
    {
        if (args.Length != 3 || args[0] != "-osint" || args[1] != "-url") return null;
        string text = args[2].Trim();
        Uri uri;
        if (text.IndexOf('"') < 0 && Uri.TryCreate(text, UriKind.Absolute, out uri) && (uri.Scheme == "http" || uri.Scheme == "https")) return text;
        try { return File.Exists(text) ? Path.GetFullPath(text) : null; } catch { return null; }
    }

    [DllImport("shell32.dll")] static extern void SHChangeNotify(int what, uint flags, IntPtr a, IntPtr b);
}
