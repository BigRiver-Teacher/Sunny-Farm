using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("晴野物语 V1.4")]
[assembly: AssemblyProduct("晴野物语")]
[assembly: AssemblyDescription("晴野物语 V1.4 Windows 单机版")]
[assembly: AssemblyCompany("Big River")]
[assembly: AssemblyVersion("1.4.0.0")]
[assembly: AssemblyFileVersion("1.4.0.0")]
[assembly: AssemblyInformationalVersion("V1.4")]

internal static class SunnyFarm {
 const int Port=8819;
 const string Url="http://127.0.0.1:8819/";
 const string Version="bigriver-farm-v6-20261230-v140-release";
 static readonly Dictionary<string,byte[]> Files=new Dictionary<string,byte[]>(StringComparer.Ordinal);
 static TcpListener listener;
 static volatile bool stopping;
 static NotifyIcon tray;
 static readonly string Profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"BigRiver","SunnyFarm","BrowserProfile");
 [STAThread] static void Main(string[] args) {
  bool serverOnly=Array.IndexOf(args,"--server-only")>=0;
  Application.EnableVisualStyles();
  Application.SetCompatibleTextRenderingDefault(false);
  try {
   if(IsOurServer()) { if(!serverOnly) OpenGame(); return; }
   LoadFiles();
   listener=new TcpListener(IPAddress.Loopback,Port);
   listener.Server.ExclusiveAddressUse=true;
   listener.Start(24);
   Thread t=new Thread(AcceptLoop);t.IsBackground=true;t.Start();
   if(serverOnly) { Thread.Sleep(Timeout.Infinite); return; }
   tray=new NotifyIcon(); tray.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);tray.Text="晴野物语 V1.4 · 正在运行";
   var menu=new ContextMenuStrip();menu.Items.Add("打开晴野物语",null,delegate { OpenGameSafe(); });
   menu.Items.Add("退出本地游戏服务",null,delegate { tray.Visible=false; Application.ExitThread(); });
   tray.ContextMenuStrip=menu;tray.DoubleClick+=delegate { OpenGameSafe(); };tray.Visible=true;
   OpenGameSafe();
   Application.Run();
  } catch(Exception ex) {
   if(!serverOnly) MessageBox.Show("无法启动晴野物语。\n如正在运行旧版，请先从任务栏右下角退出旧版游戏服务。请确认 8819 端口没有被其他程序占用。\n\n"+ex.Message,"晴野物语",MessageBoxButtons.OK,MessageBoxIcon.Error);
   Environment.ExitCode=1;
  } finally {
   stopping=true;if(listener!=null)try{listener.Stop();}catch{}
   if(tray!=null){tray.Visible=false;tray.Dispose();}
  }
 }
 static bool IsOurServer() {
  try { var rq=(HttpWebRequest)WebRequest.Create(Url+"__sunnyfarm_health");rq.Proxy=null;rq.Timeout=800;rq.ReadWriteTimeout=800;using(var rr=(HttpWebResponse)rq.GetResponse()) return rr.Headers["X-SunnyFarm-Version"]==Version; } catch {return false;}
 }
 static void LoadFiles() {
  using(Stream zip=Assembly.GetExecutingAssembly().GetManifestResourceStream("GamePayload"))
  using(ZipArchive a=new ZipArchive(zip,ZipArchiveMode.Read)) foreach(ZipArchiveEntry e in a.Entries) {
    if(e.FullName.EndsWith("/",StringComparison.Ordinal))continue;
    using(Stream inp=e.Open())using(MemoryStream m=new MemoryStream()){inp.CopyTo(m);Files.Add(e.FullName,m.ToArray());}
   }
  if(!Files.ContainsKey("index.html")||!Encoding.UTF8.GetString(Files["sw.js"]).Contains(Version))throw new InvalidOperationException("游戏资源不完整。");
 }
 static void AcceptLoop() {
  while(!stopping)try{TcpClient client=listener.AcceptTcpClient();ThreadPool.QueueUserWorkItem(Handle,client);}catch(SocketException){if(stopping)return;}catch(ObjectDisposedException){return;}
 }
 static void Handle(object obj) {
  var client=(TcpClient)obj;
  using(client) try {
    client.ReceiveTimeout=5000;client.SendTimeout=5000;client.NoDelay=true;
    using(NetworkStream stream=client.GetStream()){
     byte[] request=new byte[16384];int n=0;bool done=false;
     while(n<request.Length&&!done){int b=stream.ReadByte();if(b<0)return;request[n++]=(byte)b;if(n>=4&&request[n-4]==13&&request[n-3]==10&&request[n-2]==13&&request[n-1]==10)done=true;}
     if(!done){Send(stream,431,"Request Header Fields Too Large","text/plain",Encoding.UTF8.GetBytes("request too large"),false);return;}
     string line=Encoding.ASCII.GetString(request,0,n).Split('\n')[0].TrimEnd('\r');
     string[] parts=line.Split(' ');if(parts.Length<3){Send(stream,400,"Bad Request","text/plain",new byte[0],false);return;}
     bool head=parts[0]=="HEAD";
     if(parts[0]!="GET"&&!head){Send(stream,405,"Method Not Allowed","text/plain",new byte[0],head);return;}
     string target=parts[1].Split('?')[0];
     if(!target.StartsWith("/",StringComparison.Ordinal)){Send(stream,400,"Bad Request","text/plain",new byte[0],head);return;}
     string path=Uri.UnescapeDataString(target).TrimStart('/');
     if(path.Length==0)path="index.html";
     if(path=="__sunnyfarm_health"){Send(stream,200,"OK","text/plain",Encoding.UTF8.GetBytes(Version),head);return;}
     byte[] data;if(!Files.TryGetValue(path,out data)){Send(stream,404,"Not Found","text/plain",Encoding.UTF8.GetBytes("Not found"),head);return;}
     Send(stream,200,"OK",Mime(path),data,head);
    }
   }catch(IOException){}catch(SocketException){}catch(UriFormatException){}catch(ObjectDisposedException){}
 }
 static void Send(NetworkStream stream,int status,string reason,string mime,byte[] data,bool head) {
  byte[] header=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+" "+reason+"\r\nContent-Type: "+mime+"\r\nContent-Length: "+data.Length+"\r\nCache-Control: no-cache\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\nX-SunnyFarm-Version: "+Version+"\r\n\r\n");
  stream.Write(header,0,header.Length);if(!head&&data.Length>0)stream.Write(data,0,data.Length);
 }
 static string Mime(string fn) {
  switch(Path.GetExtension(fn).ToLowerInvariant()){
   case ".html":return "text/html; charset=utf-8";case ".css":return "text/css; charset=utf-8";
   case ".js":return "application/javascript; charset=utf-8";case ".json":return "application/json; charset=utf-8";
   case ".webmanifest":return "application/manifest+json; charset=utf-8";case ".svg":return "image/svg+xml";
   case ".png":return "image/png";case ".webp":return "image/webp";case ".ico":return "image/x-icon";case ".jpg":return "image/jpeg";default:return "application/octet-stream";
  }
 }
 static string FindBrowser() {
  var dirs=new[]{Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)};
  foreach(string d in dirs)if(!String.IsNullOrEmpty(d)){string f=Path.Combine(d,"Microsoft","Edge","Application","msedge.exe");if(File.Exists(f))return f;}
  foreach(string d in dirs)if(!String.IsNullOrEmpty(d)){string f=Path.Combine(d,"Google","Chrome","Application","chrome.exe");if(File.Exists(f))return f;}
  return null;
 }
 static void OpenGameSafe(){try{OpenGame();}catch(Exception ex){MessageBox.Show("游戏服务已启动，可在浏览器打开："+Url+"\n\n"+ex.Message,"晴野物语");}}
 static void OpenGame() {
  string b=FindBrowser();if(b!=null){Directory.CreateDirectory(Profile);var psi=new ProcessStartInfo(b,"--app="+Url+" --user-data-dir=\""+Profile+"\" --no-first-run --no-default-browser-check --disable-background-mode --disable-background-networking --disable-component-update --window-size=1280,800");psi.UseShellExecute=false;Process.Start(psi);}
  else Process.Start(new ProcessStartInfo(Url){UseShellExecute=true});
 }
}
