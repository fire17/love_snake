import AppKit
import WebKit

// The web view handles input, WebRTC and canvas painting. Physics live in
// the Love dynamic library and only the bundled page can drive the bridge.
final class Game: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
    let assets = Bundle.main.resourceURL!.appendingPathComponent("game")
    let test = CommandLine.arguments.contains("--smoke") || CommandLine.arguments.contains("--test-room") || CommandLine.arguments.contains("--host-test")
    let cosines = (0..<1024).map { Int32((10000.0 * cos(Double($0) * .pi * 2 / 1024)).rounded()) }
    var state = [Int32](repeating: 0, count: 3180)
    var window: NSWindow!
    var browser: WKWebView!
    var inspector:NSWindow?
    var canvas:WKWebView?
    var steps = 0
    var openedRoom = false
    var ready = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(test ? .accessory : .regular)
        let bar = NSMenu()
        let main = NSMenu()
        let mainItem = NSMenuItem()
        mainItem.submenu = main
        bar.addItem(mainItem)
        main.addItem(withTitle:"Quit Love Snake", action:#selector(NSApplication.terminate(_:)), keyEquivalent:"q")
        let edit = NSMenu(title:"Edit")
        let editItem = NSMenuItem()
        editItem.submenu = edit
        bar.addItem(editItem)
        for (name,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")] {
            edit.addItem(withTitle:name, action:NSSelectorFromString((key == "a" ? "selectAll" : name.lowercased()) + ":"), keyEquivalent:key)
        }
        NSApp.mainMenu = bar
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.addScriptMessageHandler(self, contentWorld:.page, name:"loveSnake")
        if test { cfg.websiteDataStore = .nonPersistent() }
        browser = WKWebView(frame:.zero, configuration:cfg)
        browser.navigationDelegate = self
        window = NSWindow(contentRect:NSRect(x:0, y:0, width:1080, height:700), styleMask:[.titled,.closable,.resizable,.miniaturizable], backing:.buffered, defer:false)
        window.title = "Love Snake"
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width:520, height:450)
        window.backgroundColor = NSColor(calibratedRed:0.09,green:0.1,blue:0.22,alpha:1)
        window.contentView = browser
        window.center()
        if test {
            window.alphaValue = 0.01
            window.orderBack(nil)
            DispatchQueue.main.asyncAfter(deadline:.now()+50) { print("timeout");exit(2) }
        } else {
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps:true)
        }
        browser.loadFileURL(assets.appendingPathComponent("index.html"),allowingReadAccessTo:assets)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool { true }
    func allowed(_ url:URL?) -> Bool {
        guard let u = url, u.isFileURL else { return false }
        return u.standardizedFileURL.path == assets.appendingPathComponent("index.html").standardizedFileURL.path
    }
    func webView(_ webView:WKWebView, decidePolicyFor a:WKNavigationAction, decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        decisionHandler(allowed(a.request.url) ? .allow : .cancel)
    }

    func userContentController(_ userContentController:WKUserContentController, didReceive message:WKScriptMessage, replyHandler:@escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, allowed(message.webView?.url),
              let msg = message.body as? [String:Any], let op = msg["op"] as? String else {
            replyHandler(nil, "Invalid request")
            return
        }
        var ok:UInt32 = 0
        switch op {
        case "atlas":
            if inspector == nil {
                let panel = NSWindow(contentRect:NSRect(x:0,y:0,width:1190,height:790),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
                panel.title = "Love Atlas"
                panel.isReleasedWhenClosed = false
                panel.center()
                let view = WKWebView()
                panel.contentView = view
                inspector = panel
                canvas = view
                if test { panel.alphaValue = 0.01 }
                let url = URL(string:assets.appendingPathComponent("atlas.html").absoluteString + "#native")!
                view.loadFileURL(url,allowingReadAccessTo:assets)
            }
            if test { inspector?.orderBack(nil) } else { inspector?.makeKeyAndOrderFront(nil) }
            replyHandler(true,nil)
            return
        case "projection":
            guard let view = canvas, inspector?.isVisible == true,
                  let data = msg["data"] as? String, data.utf8.count < 180000 else {
                replyHandler(false,nil)
                return
            }
            view.callAsyncJavaScript("window.postMessage(JSON.parse(raw), '*')", arguments:["raw":data],in:nil,in:.page) { _ in }
            replyHandler(true,nil)
            return
        case "fullscreen":
            window.toggleFullScreen(nil)
            replyHandler(true,nil)
            return
        case "copy":
            guard let link = msg["text"] as? String, link.range(of:"^https://love-snake\\.akeyo\\.io/#room=[A-HJ-NP-Z2-9]{8}$",options:.regularExpression) != nil else { break }
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(link,forType:.string)
            replyHandler(true,nil)
            return
        case "start":
            if let seed = msg["seed"] as? Int32, seed >= 0 {
                ok = snake_start(&state,3180,seed)
                ready = ok == 1
            }
        case "seat":
            if ready, let i = msg["index"] as? UInt32, let role = msg["role"] as? Int32 {
                ok = snake_seat(&state,3180,i,role)
            }
        case "step":
            if ready, let w = msg["wishes"] as? [Int32], w.count == 16,
              w.allSatisfy({ $0 >= 0 && $0 < 1024 }) {
                for i in 0..<8 {
                    state[10+304*i] = w[i*2]
                    state[11+304*i] = w[i*2+1] == 1 ? 1 : 0
                }
                ok = snake_step(&state,3180,cosines,1024)
                if ok == 1 { steps += 1 }
            }
        default: break
        }
        guard ok == 1 else { replyHandler(nil,"Invalid engine request");return }
        replyHandler(state.withUnsafeBytes { Data($0).base64EncodedString() },nil)
    }

    // Test runs use an isolated profile, a non-activating window and real game controls.
    func webView(_ webView:WKWebView, didFinish navigation:WKNavigation!) {
        if !test { return }
        var script = "$('nickname').value='MacSnake';"
        if CommandLine.arguments.contains("--host-test") {
            script += "$('create').click()"
        } else if let i = CommandLine.arguments.firstIndex(of:"--test-room"), i+1 < CommandLine.arguments.count {
            let code = CommandLine.arguments[i+1]
            guard code.range(of:"^[A-HJ-NP-Z2-9]{8}$",options:.regularExpression) != nil else { exit(3) }
            script += "$('join').click();$('code').value='\(code)';$('create').click()"
        } else { script += "$('solo').click();$('systemToggle').click()" }
        browser.evaluateJavaScript(script) { _,error in
            if let e = error { print(e);exit(1) }
            self.poll()
        }
    }
    func poll() {
        DispatchQueue.main.asyncAfter(deadline:.now()+0.6) {
            self.browser.evaluateJavaScript("""
                (()=>{ if (mode==='guest') aim=768
                return [native,mode,code,snap?.[0]||0,peers.size,$('status').textContent,typeof RTCPeerConnection,
                        roster.filter(p=>p?.human).length,peers.get(1)?.a ?? -1, trace ? 'Connected' : ''] })()
                """) { result,error in
                guard let a=result as? [Any], (a[0] as? Bool) == true,let m=a[1] as? String else {
                    print("No bridge",String(describing:error));exit(1)
                }
                if m=="host" && !self.openedRoom {
                    print("ROOM",a[2])
                    fflush(stdout)
                    self.openedRoom = true
                }
                if m=="menu",let status=a[5] as? String, !status.hasSuffix("…") && !status.isEmpty {
                    print("Could not join",a);exit(1)
                }
                if (m=="solo" && self.steps>15 && (a[9] as? String ?? "").contains("Connected")) || (m=="host" && self.steps>20 && (a[8] as? Int)==256) ||
                  (m=="guest" && (a[7] as? Int ?? 0)>1 && (a[3] as? Int ?? 0)>10) {
                    if m == "solo", let view = self.canvas {
                        view.evaluateJavaScript("document.getElementById('connect').innerText + ' ' + document.getElementById('tick').innerText") { value,_ in
                            if let label = value as? String, label.contains("Native"), label.contains("#") {
                                print("PASS native Love Atlas",label)
                                exit(0)
                            }
                            self.poll()
                        }
                        return
                    }
                    print("PASS",m,"native steps",self.steps,"RTC",a[6],"humans",a[7],"tick",a[3],"trace",a[9])
                    fflush(stdout)
                    DispatchQueue.main.asyncAfter(deadline:.now()+1.5) { exit(0) }
                } else { self.poll() }
            }
        }
    }
}
let app = NSApplication.shared
let game = Game()
app.delegate = game
app.run()
