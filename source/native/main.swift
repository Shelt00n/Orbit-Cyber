import Cocoa
import WebKit
import UniformTypeIdentifiers
import Darwin

let fm = FileManager.default
let res = Bundle.main.resourceURL!
let appSupport = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Orbit Cyber")
let stateURL = appSupport.appendingPathComponent("academy.json")
let maxSize = 20*1024*1024
func bounded(_ u:URL) throws -> Data {
    let a = try u.resourceValues(forKeys:[.isRegularFileKey,.fileSizeKey])
    guard a.isRegularFile == true, (a.fileSize ?? Int.max) <= maxSize else {throw CocoaError(.fileReadTooLarge)}
    return try Data(contentsOf:u)
}
final class Delegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var window:NSWindow!
    var web:WKWebView!
    var current:Process?
    var closing=false
    var loaded=false
    func send(_ kind:String,_ value:Any = "") {
        web.callAsyncJavaScript("window.receive(kind,value)", arguments:["kind":kind,"value":value], in:nil,in:.page){ _ in }
    }
    @objc func prefs(){send("settings")}
    @objc func search(){send("search")}
    @objc func home(){send("home")}
    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu=NSMenu()
        func submenu(_ name:String) -> NSMenu {
            let m=NSMenu(title:name)
            menu.addItem(withTitle:name,action:nil,keyEquivalent:"").submenu=m
            return m
        }
        let a=submenu("Orbit Cyber")
        a.addItem(withTitle:"Настройки…",action:#selector(prefs),keyEquivalent:",").target=self
        a.addItem(.separator())
        a.addItem(withTitle:"Скрыть",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        a.addItem(withTitle:"Завершить Orbit Cyber",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let file=submenu("Файл")
        file.addItem(withTitle:"Главная",action:#selector(home),keyEquivalent:"1").target=self
        file.addItem(withTitle:"Поиск…",action:#selector(search),keyEquivalent:"k").target=self
        file.addItem(withTitle:"Закрыть окно",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let edit=submenu("Правка")
        for (n,key,act) in [("Отменить","z","undo:"),("Повторить","Z","redo:"),("Вырезать","x","cut:"),("Копировать","c","copy:"),("Вставить","v","paste:"),("Выделить всё","a","selectAll:")] {
            edit.addItem(withTitle:n,action:Selector(act),keyEquivalent:key)
        }
        let win=submenu("Окно")
        win.addItem(withTitle:"Свернуть",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:"Развернуть",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        NSApp.windowsMenu=win
        NSApp.mainMenu=menu
        let bounds=NSScreen.main?.visibleFrame ?? NSRect(x:0,y:0,width:1280,height:800)
        let rect=NSRect(x:0,y:0,width:min(bounds.width-24,1320),height:min(bounds.height-54,850))
        window=NSWindow(contentRect:rect,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.title="Orbit Cyber"
        window.contentMinSize=NSSize(width:620,height:460)
        window.center()
        window.setFrameAutosaveName("OrbitReader")
        let cfg=WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        cfg.userContentController.add(self,name:"orbit")
        web=WKWebView(frame:rect,configuration:cfg)
        web.navigationDelegate=self
        window.contentView=web
        present()
        load()
    }
    func present(){
        if window.isMiniaturized {window.deminiaturize(nil)}
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    func load(){
        guard let html=try? String(contentsOf:res.appendingPathComponent("index.html"),encoding:.utf8) else {return}
        web.loadHTMLString(html,baseURL:nil)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView){loaded=false; load()}
    func webView(_ webView:WKWebView, decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        let u=action.request.url
        if action.navigationType == .linkActivated,let url=u,url.scheme=="https" {
            NSWorkspace.shared.open(url)
        }
        decisionHandler(u?.absoluteString=="about:blank" && action.navigationType == .other ? .allow : .cancel)
    }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool {present();return true}
    func stop(){if let p=current,p.isRunning {kill(p.processIdentifier,SIGKILL)};current=nil}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        stop()
        if !loaded || closing {return .terminateNow}
        closing=true
        web.evaluateJavaScript("window.flush()"){_,_ in
            DispatchQueue.main.async{sender.reply(toApplicationShouldTerminate:true)}
        }
        return .terminateLater
    }
    func python(_ req: [String:Any]) {
        guard let code=req["code"] as? String,code.utf8.count<=32000,let inputs=req["inputs"] as? [[String]],inputs.count<=12,
            let input=try? JSONSerialization.data(withJSONObject:["code":code,"inputs":inputs]),input.count<110000 else {send("failure","Слишком большой запрос");return}
        stop()
        let p=Process(),pin=Pipe(),pout=Pipe()
        p.executableURL=Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("OrbitRunner")
        p.standardInput=pin;p.standardOutput=pout;p.standardError=pout;p.environment=["LANG":"en_US.UTF-8"]
        p.currentDirectoryURL=URL(fileURLWithPath:"/")
        do {try p.run()}catch{send("failure",error.localizedDescription);return}
        current=p
        DispatchQueue.global().async {
            try? pin.fileHandleForWriting.write(contentsOf:input)
            try? pin.fileHandleForWriting.close()
        }
        DispatchQueue.main.asyncAfter(deadline:.now()+4) {
            if self.current===p && p.isRunning {self.stop();self.send("failure","Превышено время выполнения (4 с). Проверь условие цикла.")}
        }
        DispatchQueue.global().async {
            var data=Data()
            while let part=try? pout.fileHandleForReading.read(upToCount:8192),!part.isEmpty {
                data.append(part)
                if data.count>65536 {if p.isRunning {kill(p.processIdentifier,SIGKILL)};break}
            }
            p.waitUntilExit()
            DispatchQueue.main.async {
                if self.current !== p {return}
                self.current=nil
                if data.count>65536 {self.send("failure","Превышен предел вывода (64 КБ)")}
                else if p.terminationStatus==0,let result=try? JSONSerialization.jsonObject(with:data) as? [[String:Any]],result.count==inputs.count {self.send("results",result)}
                else if p.terminationStatus==71 {self.send("failure","macOS не разрешила создать изолированный процесс. Код не запускался.")}
                else {self.send("failure","Процесс остановлен. Проверь время, объём памяти и формат результата.")}
            }
        }
    }
    func userContentController(_ u:WKUserContentController,didReceive m:WKScriptMessage){
        guard m.frameInfo.isMainFrame,let d=m.body as? [String:Any],let op=d["op"] as? String else{return}
        do {
            switch op {
            case "load":
                loaded=true
                if fm.fileExists(atPath:stateURL.path) {send("load",String(decoding:try bounded(stateURL),as:UTF8.self))}
                else {send("load","")}
            case "save","export":
                guard let raw=d["raw"] as? String else{return}
                let bytes=Data(raw.utf8)
                guard bytes.count<=maxSize,let j=try JSONSerialization.jsonObject(with:bytes) as? [String:Any],j["version"] as? Int==2 else {throw CocoaError(.fileWriteUnknown)}
                if op=="save" {
                    try fm.createDirectory(at:appSupport,withIntermediateDirectories:true)
                    try bytes.write(to:stateURL,options:.atomic)
                } else {
                    let panel=NSSavePanel()
                    panel.nameFieldStringValue="Orbit-Cyber.json"
                    panel.allowedContentTypes=[.json]
                    panel.beginSheetModal(for:window){r in if r == .OK,let dest=panel.url{
                        do{try bytes.write(to:dest,options:.atomic);self.send("toast","Копия сохранена")}catch{self.send("toast",error.localizedDescription)}
                    }}
                }
            case "import":
                let panel=NSOpenPanel()
                panel.allowedContentTypes=[.json];panel.allowsMultipleSelection=false
                panel.beginSheetModal(for:window){r in if r == .OK,let url=panel.url{
                    do{self.send("preview",String(decoding:try bounded(url),as:UTF8.self))}catch{self.send("toast",error.localizedDescription)}
                }}
            case "run":python(d)
            case "stop":stop()
            case "theme":
                let t=d["mode"] as? String
                window.appearance=t=="light" ? NSAppearance(named:.aqua):t=="dark" ? NSAppearance(named:.darkAqua):nil
            default:break
            }
        } catch {send("toast","Ошибка локальных данных. "+error.localizedDescription)}
    }
}
// Writing a request to a runner that already exited must not end the app.
signal(SIGPIPE,SIG_IGN)
let app=NSApplication.shared
let delegate=Delegate()
app.setActivationPolicy(.regular)
app.delegate=delegate
app.run()
