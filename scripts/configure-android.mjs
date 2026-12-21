import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  throw new Error(`Missing AndroidManifest.xml at ${manifestPath}`);
}

let xml = fs.readFileSync(manifestPath, 'utf8');

const requiredPermissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.CHANGE_NETWORK_STATE',
  'android.permission.ACCESS_WIFI_STATE',
  'android.permission.CHANGE_WIFI_MULTICAST_STATE',
  'android.permission.WAKE_LOCK',
];

for (const perm of requiredPermissions) {
  if (!xml.includes(perm)) {
    xml = xml.replace(
      '<application',
      `<uses-permission android:name="${perm}" />\n    <application`
    );
  }
}

// Allow cleartext ws://<local-ip>:8787/ws for offline Wi-Fi Hotspot / LAN rooms
if (!xml.includes('android:usesCleartextTraffic')) {
  xml = xml.replace(
    /<application(?=\s|>)/,
    '<application\n        android:usesCleartextTraffic="true"'
  );
} else {
  xml = xml.replace(
    /android:usesCleartextTraffic="false"/,
    'android:usesCleartextTraffic="true"'
  );
}

if (!xml.includes('android:networkSecurityConfig')) {
  xml = xml.replace(
    /<application(?=\s|>)/,
    '<application\n        android:networkSecurityConfig="@xml/network_security_config"'
  );
}

if (!xml.includes('android:screenOrientation')) {
  xml = xml.replace(
    /<activity(?=\s)/,
    '<activity\n            android:screenOrientation="sensorLandscape"\n            android:hardwareAccelerated="true"'
  );
} else if (!xml.includes('android:hardwareAccelerated')) {
  xml = xml.replace(
    /<activity(?=\s)/,
    '<activity\n            android:hardwareAccelerated="true"'
  );
}

fs.writeFileSync(manifestPath, xml, 'utf8');

// Write res/xml/network_security_config.xml allowing LAN Hotspot ws:// traffic
const netSecPath = path.resolve('android/app/src/main/res/xml/network_security_config.xml');
fs.mkdirSync(path.dirname(netSecPath), { recursive: true });
const netSecXml = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Required for offline Wi-Fi Hotspot / LAN WebSocket connections (ws://192.168.*:8787/ws).
         Online multiplayer continues to use encrypted wss://. -->
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`;
fs.writeFileSync(netSecPath, netSecXml, 'utf8');

// Write pure-JDK RFC 6455 LAN WebSocket server (zero extra Gradle dependencies)
const pkgDir = path.resolve('android/app/src/main/java/com/qafzatalabtal/game');
fs.mkdirSync(pkgDir, { recursive: true });

const lanServerPath = path.join(pkgDir, 'LanWebSocketServer.java');
const lanServerCode = `package com.qafzatalabtal.game;

import android.util.Base64;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.BindException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Lightweight RFC 6455 WebSocket server running inside the Android Host device
 * for offline Wi-Fi / Hotspot LAN multiplayer. Uses only standard JDK classes
 * so Capacitor 7 & Gradle require zero extra dependencies.
 */
public class LanWebSocketServer {
    public interface Listener {
        void onClientOpen(String clientId);
        void onClientMessage(String clientId, String message);
        void onClientClose(String clientId);
    }

    private static final String TAG = "QafzatLan";
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    private static final int MAX_HEADER_BYTES = 16 * 1024;
    private static final int MAX_FRAME_BYTES = 256 * 1024;

    private final Listener listener;
    private final AtomicBoolean running = new AtomicBoolean(false);
    private final AtomicInteger idSeq = new AtomicInteger(0);
    private final ConcurrentHashMap<String, ClientSession> clients = new ConcurrentHashMap<>();

    private ServerSocket serverSocket;
    private Thread acceptThread;
    private ExecutorService clientPool;
    private int boundPort = 8787;
    private volatile String lastError = "";

    public LanWebSocketServer(Listener listener) {
        this.listener = listener;
    }

    public String getLastError() {
        return lastError != null ? lastError : "";
    }

    public synchronized boolean start(int port) {
        if (running.get() && serverSocket != null && !serverSocket.isClosed()) {
            lastError = "";
            return true;
        }
        stop();
        lastError = "";
        int targetPort = (port > 0 && port <= 65535) ? port : 8787;

        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                ServerSocket ss = new ServerSocket();
                ss.setReuseAddress(true);
                ss.bind(new InetSocketAddress("0.0.0.0", targetPort), 16);
                this.serverSocket = ss;
                this.boundPort = ss.getLocalPort();
                this.clientPool = Executors.newCachedThreadPool();
                this.running.set(true);

                this.acceptThread = new Thread(this::acceptLoop, "QafzatLanAccept");
                this.acceptThread.setDaemon(true);
                this.acceptThread.start();
                Log.i(TAG, "LAN WebSocket server started on 0.0.0.0:" + this.boundPort);
                return true;
            } catch (BindException e) {
                lastError = "BindException: " + (e.getMessage() != null ? e.getMessage() : ("port " + targetPort + " in use"));
                Log.e(TAG, "Port bind failed (attempt " + attempt + "): " + lastError, e);
                stop();
                if (attempt == 1) {
                    try {
                        Thread.sleep(150);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            } catch (Throwable e) {
                lastError = e.getClass().getSimpleName() + (e.getMessage() != null ? ": " + e.getMessage() : "");
                Log.e(TAG, "Failed to start LAN WebSocket server: " + lastError, e);
                stop();
                return false;
            }
        }
        return false;
    }

    public synchronized void stop() {
        running.set(false);
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
            serverSocket = null;
        }
        for (ClientSession session : clients.values()) {
            session.closeQuietly();
        }
        clients.clear();
        if (clientPool != null) {
            clientPool.shutdownNow();
            clientPool = null;
        }
        acceptThread = null;
    }

    public boolean isRunning() {
        return running.get();
    }

    public int getPort() {
        return boundPort;
    }

    public int getClientCount() {
        return clients.size();
    }

    public void sendToClient(String clientId, String jsonPayload) {
        ClientSession session = clients.get(clientId);
        if (session != null && jsonPayload != null) {
            session.sendText(jsonPayload);
        }
    }

    public void broadcast(String jsonPayload) {
        if (jsonPayload == null) return;
        byte[] data = jsonPayload.getBytes(StandardCharsets.UTF_8);
        for (ClientSession session : clients.values()) {
            session.sendFrame(0x1, data);
        }
    }

    public static boolean hasDetectedLocalIp() {
        return detectLocalIpAddress() != null;
    }

    public static String getLocalIpAddress() {
        String detected = detectLocalIpAddress();
        return detected != null ? detected : "192.168.43.1";
    }

    private static String detectLocalIpAddress() {
        String bestIp = null;
        int bestScore = 0;
        try {
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            while (interfaces != null && interfaces.hasMoreElements()) {
                NetworkInterface nif = interfaces.nextElement();
                if (!nif.isUp() || nif.isLoopback() || nif.isVirtual()) {
                    continue;
                }
                String name = nif.getName().toLowerCase(Locale.ROOT);
                if (isExcludedInterface(name)) {
                    continue;
                }
                Enumeration<InetAddress> addrs = nif.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (!(addr instanceof Inet4Address) || addr.isLoopbackAddress()) {
                        continue;
                    }
                    String ip = addr.getHostAddress();
                    if (ip == null || ip.startsWith("127.") || ip.startsWith("169.254.") || !isPrivateIpv4(ip)) {
                        continue;
                    }
                    int score = scoreInterface(name, ip);
                    if (score > bestScore) {
                        bestScore = score;
                        bestIp = ip;
                    }
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Error scanning network interfaces for LAN IP", e);
        }
        return bestIp;
    }

    private static boolean isExcludedInterface(String name) {
        return name.startsWith("rmnet")
            || name.startsWith("ccmni")
            || name.startsWith("pdp")
            || name.startsWith("wwan")
            || name.startsWith("tun")
            || name.startsWith("ppp")
            || name.startsWith("dummy");
    }

    private static boolean isPrivateIpv4(String ip) {
        if (ip.startsWith("192.168.") || ip.startsWith("10.")) {
            return true;
        }
        if (ip.startsWith("172.")) {
            String[] parts = ip.split("\\\\.");
            if (parts.length >= 2) {
                try {
                    int second = Integer.parseInt(parts[1]);
                    return second >= 16 && second <= 31;
                } catch (NumberFormatException ignored) {
                    return false;
                }
            }
        }
        return false;
    }

    private static int scoreInterface(String name, String ip) {
        int score = 1;
        if (name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("softap")) {
            score += 60;
        } else if (name.startsWith("p2p")) {
            score += 45;
        } else if (name.startsWith("wlan")) {
            score += 35;
        } else if (name.startsWith("rndis") || name.startsWith("eth")) {
            score += 20;
        }
        if (ip.equals("192.168.43.1") || ip.startsWith("192.168.43.")) {
            score += 40;
        } else if (ip.startsWith("192.168.137.") || ip.startsWith("192.168.49.") || ip.startsWith("172.20.10.")) {
            score += 35;
        } else if (ip.startsWith("192.168.")) {
            score += 25;
        } else if (ip.startsWith("10.")) {
            score += 15;
        } else if (ip.startsWith("172.")) {
            score += 10;
        }
        return score;
    }

    private void acceptLoop() {
        while (running.get() && serverSocket != null) {
            try {
                Socket socket = serverSocket.accept();
                socket.setTcpNoDelay(true);
                if (clients.size() >= 16) {
                    socket.close();
                    continue;
                }
                ExecutorService pool = this.clientPool;
                if (pool == null || pool.isShutdown()) {
                    socket.close();
                    break;
                }
                String clientId = "c_" + idSeq.incrementAndGet();
                ClientSession session = new ClientSession(clientId, socket);
                pool.execute(session);
            } catch (IOException e) {
                if (!running.get()) break;
            }
        }
    }

    private final class ClientSession implements Runnable {
        private final String clientId;
        private final Socket socket;
        private final Object writeLock = new Object();
        private InputStream in;
        private OutputStream out;
        private volatile boolean opened = false;

        ClientSession(String clientId, Socket socket) {
            this.clientId = clientId;
            this.socket = socket;
        }

        @Override
        public void run() {
            try {
                in = socket.getInputStream();
                out = socket.getOutputStream();

                if (!performHandshake()) {
                    return;
                }

                clients.put(clientId, this);
                opened = true;
                listener.onClientOpen(clientId);

                readLoop();
            } catch (Exception ignored) {
            } finally {
                clients.remove(clientId);
                closeQuietly();
                if (opened) {
                    opened = false;
                    listener.onClientClose(clientId);
                }
            }
        }

        private boolean performHandshake() throws Exception {
            ByteArrayOutputStream headerBuf = new ByteArrayOutputStream();
            int state = 0;
            while (headerBuf.size() < MAX_HEADER_BYTES) {
                int b = in.read();
                if (b == -1) return false;
                headerBuf.write(b);
                if ((state == 0 || state == 2) && b == '\\r') {
                    state++;
                } else if ((state == 1 || state == 3) && b == '\\n') {
                    state++;
                    if (state == 4) break;
                } else {
                    state = (b == '\\r') ? 1 : 0;
                }
            }
            if (state != 4) return false;

            String headerText = headerBuf.toString(StandardCharsets.ISO_8859_1.name());
            String[] lines = headerText.split("\\r\\n");
            if (lines.length == 0) return false;

            String requestLine = lines[0];
            if (requestLine.startsWith("GET /health ")) {
                String body = "{\\"ok\\":true,\\"mode\\":\\"lan\\",\\"clients\\":" + clients.size() + "}";
                byte[] bodyBytes = body.getBytes(StandardCharsets.UTF_8);
                String resp = "HTTP/1.1 200 OK\\r\\n"
                    + "Content-Type: application/json\\r\\n"
                    + "Access-Control-Allow-Origin: *\\r\\n"
                    + "Content-Length: " + bodyBytes.length + "\\r\\n"
                    + "Connection: close\\r\\n\\r\\n";
                synchronized (writeLock) {
                    out.write(resp.getBytes(StandardCharsets.ISO_8859_1));
                    out.write(bodyBytes);
                    out.flush();
                }
                return false;
            }

            Map<String, String> headers = new HashMap<>();
            for (int i = 1; i < lines.length; i++) {
                int colon = lines[i].indexOf(':');
                if (colon > 0) {
                    String k = lines[i].substring(0, colon).trim().toLowerCase(Locale.ROOT);
                    String v = lines[i].substring(colon + 1).trim();
                    headers.put(k, v);
                }
            }

            String wsKey = headers.get("sec-websocket-key");
            if (wsKey == null || wsKey.isEmpty()) {
                return false;
            }

            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            byte[] hash = sha1.digest((wsKey + WS_GUID).getBytes(StandardCharsets.ISO_8859_1));
            String accept = Base64.encodeToString(hash, Base64.NO_WRAP);

            String upgradeResponse = "HTTP/1.1 101 Switching Protocols\\r\\n"
                + "Upgrade: websocket\\r\\n"
                + "Connection: Upgrade\\r\\n"
                + "Sec-WebSocket-Accept: " + accept + "\\r\\n\\r\\n";

            synchronized (writeLock) {
                out.write(upgradeResponse.getBytes(StandardCharsets.ISO_8859_1));
                out.flush();
            }
            return true;
        }

        private void readLoop() throws IOException {
            ByteArrayOutputStream fragmentBuf = null;
            int fragmentOpcode = 0;

            while (running.get() && !socket.isClosed()) {
                int b0 = in.read();
                if (b0 == -1) break;
                int b1 = in.read();
                if (b1 == -1) break;

                boolean fin = (b0 & 0x80) != 0;
                int opcode = b0 & 0x0F;
                boolean masked = (b1 & 0x80) != 0;
                long payloadLen = b1 & 0x7F;

                if (payloadLen == 126) {
                    int hi = readByteOrEof();
                    int lo = readByteOrEof();
                    payloadLen = ((hi & 0xFF) << 8) | (lo & 0xFF);
                } else if (payloadLen == 127) {
                    long len = 0;
                    for (int i = 0; i < 8; i++) {
                        len = (len << 8) | (readByteOrEof() & 0xFF);
                    }
                    payloadLen = len;
                }

                if (payloadLen < 0 || payloadLen > MAX_FRAME_BYTES) {
                    sendFrame(0x8, new byte[0]);
                    break;
                }

                byte[] maskKey = null;
                if (masked) {
                    maskKey = readExact(4);
                }

                byte[] payload = readExact((int) payloadLen);
                if (masked && maskKey != null) {
                    for (int i = 0; i < payload.length; i++) {
                        payload[i] = (byte) (payload[i] ^ maskKey[i & 3]);
                    }
                }

                if (opcode == 0x8) { // Close
                    sendFrame(0x8, new byte[0]);
                    break;
                } else if (opcode == 0x9) { // Ping -> Pong
                    sendFrame(0xA, payload);
                } else if (opcode == 0xA) { // Pong
                    continue;
                } else if (opcode == 0x1 || opcode == 0x0) {
                    if (opcode == 0x1 && fin && fragmentBuf == null) {
                        listener.onClientMessage(clientId, new String(payload, StandardCharsets.UTF_8));
                    } else {
                        if (opcode == 0x1) {
                            fragmentBuf = new ByteArrayOutputStream();
                            fragmentOpcode = opcode;
                        }
                        if (fragmentBuf != null && fragmentOpcode == 0x1) {
                            if (fragmentBuf.size() + payload.length > MAX_FRAME_BYTES) {
                                break;
                            }
                            fragmentBuf.write(payload);
                            if (fin) {
                                String msg = fragmentBuf.toString(StandardCharsets.UTF_8.name());
                                fragmentBuf = null;
                                listener.onClientMessage(clientId, msg);
                            }
                        }
                    }
                }
            }
        }

        private int readByteOrEof() throws IOException {
            int b = in.read();
            if (b == -1) throw new EOFException();
            return b;
        }

        private byte[] readExact(int len) throws IOException {
            byte[] buf = new byte[len];
            int offset = 0;
            while (offset < len) {
                int r = in.read(buf, offset, len - offset);
                if (r == -1) throw new EOFException();
                offset += r;
            }
            return buf;
        }

        void sendText(String text) {
            sendFrame(0x1, text.getBytes(StandardCharsets.UTF_8));
        }

        void sendFrame(int opcode, byte[] payload) {
            synchronized (writeLock) {
                if (out == null || socket.isClosed()) return;
                try {
                    out.write(0x80 | (opcode & 0x0F));
                    int len = payload.length;
                    if (len < 126) {
                        out.write(len);
                    } else if (len <= 65535) {
                        out.write(126);
                        out.write((len >> 8) & 0xFF);
                        out.write(len & 0xFF);
                    } else {
                        out.write(127);
                        for (int i = 7; i >= 0; i--) {
                            out.write((int) ((len >>> (8 * i)) & 0xFF));
                        }
                    }
                    if (len > 0) {
                        out.write(payload);
                    }
                    out.flush();
                } catch (IOException ignored) {
                    closeQuietly();
                }
            }
        }

        void closeQuietly() {
            try {
                socket.close();
            } catch (IOException ignored) {
            }
        }
    }
}
`;

fs.writeFileSync(lanServerPath, lanServerCode, 'utf8');

// Update MainActivity.java with LandscapeBridge + AndroidLanServer bridge
const mainActPath = path.join(pkgDir, 'MainActivity.java');
const mainActCode = `package com.qafzatalabtal.game;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "QafzatLan";
    private LanWebSocketServer lanServer;
    private boolean lanBridgeInitialized = false;
    private volatile String lastBridgeError = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        enableImmersiveMode();
        ensureLanBridgeInitialized();
    }

    @Override
    public void onResume() {
        super.onResume();
        ensureLanBridgeInitialized();
    }

    private synchronized void ensureLanBridgeInitialized() {
        if (lanBridgeInitialized) {
            return;
        }
        if (this.bridge == null || this.bridge.getWebView() == null) {
            return;
        }
        try {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            settings.setDomStorageEnabled(true);
            settings.setJavaScriptEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            webView.addJavascriptInterface(new LandscapeBridge(), "AndroidInterface");

            lanServer = new LanWebSocketServer(new LanWebSocketServer.Listener() {
                @Override
                public void onClientOpen(String clientId) {
                    dispatchLanJs(
                        webView,
                        "if(window.__qafzatLanBridge){window.__qafzatLanBridge.onOpen(" + toJsonLiteral(clientId) + ");}"
                    );
                }

                @Override
                public void onClientMessage(String clientId, String message) {
                    dispatchLanJs(
                        webView,
                        "if(window.__qafzatLanBridge){window.__qafzatLanBridge.onMessage("
                            + toJsonLiteral(clientId)
                            + ","
                            + toJsonLiteral(message)
                            + ");}"
                    );
                }

                @Override
                public void onClientClose(String clientId) {
                    dispatchLanJs(
                        webView,
                        "if(window.__qafzatLanBridge){window.__qafzatLanBridge.onClose(" + toJsonLiteral(clientId) + ");}"
                    );
                }
            });

            webView.addJavascriptInterface(new LanServerBridge(), "AndroidLanServer");
            lanBridgeInitialized = true;
            lastBridgeError = "";
            Log.i(TAG, "AndroidLanServer bridge initialized.");
        } catch (Throwable t) {
            lastBridgeError = t.getClass().getSimpleName() + (t.getMessage() != null ? ": " + t.getMessage() : "");
            Log.e(TAG, "Failed to initialize AndroidLanServer bridge: " + lastBridgeError, t);
        }
    }

    @Override
    public void onDestroy() {
        if (lanServer != null) {
            lanServer.stop();
            lanServer = null;
        }
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enableImmersiveMode();
    }

    private void dispatchLanJs(WebView webView, String script) {
        webView.post(() -> {
            if (!isDestroyed() && !isFinishing()) {
                webView.evaluateJavascript(script, null);
            }
        });
    }

    private static String toJsonLiteral(String value) {
        if (value == null) return "null";
        StringBuilder sb = new StringBuilder(value.length() + 16);
        sb.append('"');
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '\\\\': sb.append("\\\\\\\\"); break;
                case '"': sb.append("\\\\\\""); break;
                case '\\b': sb.append("\\\\b"); break;
                case '\\f': sb.append("\\\\f"); break;
                case '\\n': sb.append("\\\\n"); break;
                case '\\r': sb.append("\\\\r"); break;
                case '\\t': sb.append("\\\\t"); break;
                case '\\u2028': sb.append("\\\\u2028"); break;
                case '\\u2029': sb.append("\\\\u2029"); break;
                default:
                    if (c < 0x20) {
                        sb.append(String.format("\\\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
            }
        }
        sb.append('"');
        return sb.toString();
    }

    private void enableImmersiveMode() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }

    public class LandscapeBridge {
        @JavascriptInterface
        public void lockLandscape() {
            runOnUiThread(() -> setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE));
        }
    }

    public class LanServerBridge {
        @JavascriptInterface
        public boolean startServer(int port) {
            try {
                if (lanServer == null) {
                    ensureLanBridgeInitialized();
                }
                if (lanServer == null) {
                    lastBridgeError = "LAN server not initialized";
                    Log.e(TAG, lastBridgeError);
                    return false;
                }
                boolean ok = lanServer.start(port);
                lastBridgeError = ok ? "" : lanServer.getLastError();
                return ok;
            } catch (Throwable t) {
                lastBridgeError = t.getClass().getSimpleName() + (t.getMessage() != null ? ": " + t.getMessage() : "");
                Log.e(TAG, "Exception in startServer: " + lastBridgeError, t);
                return false;
            }
        }

        @JavascriptInterface
        public void stopServer() {
            if (lanServer != null) {
                lanServer.stop();
            }
        }

        @JavascriptInterface
        public boolean isRunning() {
            return lanServer != null && lanServer.isRunning();
        }

        @JavascriptInterface
        public int getPort() {
            return lanServer != null ? lanServer.getPort() : 8787;
        }

        @JavascriptInterface
        public String getLocalIp() {
            return LanWebSocketServer.getLocalIpAddress();
        }

        @JavascriptInterface
        public boolean isIpDetected() {
            return LanWebSocketServer.hasDetectedLocalIp();
        }

        @JavascriptInterface
        public String getLastError() {
            if (lastBridgeError != null && !lastBridgeError.isEmpty()) {
                return lastBridgeError;
            }
            return lanServer != null ? lanServer.getLastError() : "LAN server not initialized";
        }

        @JavascriptInterface
        public int getClientCount() {
            return lanServer != null ? lanServer.getClientCount() : 0;
        }

        @JavascriptInterface
        public void sendToClient(String clientId, String jsonPayload) {
            if (lanServer != null) {
                lanServer.sendToClient(clientId, jsonPayload);
            }
        }

        @JavascriptInterface
        public void broadcast(String jsonPayload) {
            if (lanServer != null) {
                lanServer.broadcast(jsonPayload);
            }
        }
    }
}
`;

fs.writeFileSync(mainActPath, mainActCode, 'utf8');

// Verify outputs strictly
const finalXml = fs.readFileSync(manifestPath, 'utf8');
for (const perm of requiredPermissions) {
  if (!finalXml.includes(perm)) {
    throw new Error(`AndroidManifest.xml missing permission: ${perm}`);
  }
}
if (
  !finalXml.includes('sensorLandscape') ||
  !finalXml.includes('hardwareAccelerated') ||
  !finalXml.includes('networkSecurityConfig') ||
  !finalXml.includes('usesCleartextTraffic="true"')
) {
  throw new Error('AndroidManifest.xml verification failed.');
}
for (const file of [mainActPath, lanServerPath, netSecPath]) {
  if (!fs.existsSync(file)) {
    throw new Error(`Expected file was not created: ${file}`);
  }
}

const finalLanServer = fs.readFileSync(lanServerPath, 'utf8');
if (finalLanServer.includes('java.util.Base64')) {
  throw new Error('LanWebSocketServer.java must use android.util.Base64 for API 23+ compatibility.');
}
if (
  !finalLanServer.includes('android.util.Base64') ||
  !finalLanServer.includes('getLastError()') ||
  !finalLanServer.includes('hasDetectedLocalIp()')
) {
  throw new Error('LanWebSocketServer.java verification failed.');
}

const finalMainAct = fs.readFileSync(mainActPath, 'utf8');
if (
  !finalMainAct.includes('ensureLanBridgeInitialized()') ||
  !finalMainAct.includes('getLastError()') ||
  !finalMainAct.includes('isIpDetected()') ||
  !finalMainAct.includes('MIXED_CONTENT_ALWAYS_ALLOW')
) {
  throw new Error('MainActivity.java verification failed.');
}

console.log(
  'Configured & verified AndroidManifest.xml, network_security_config.xml, LanWebSocketServer.java, and MainActivity.java for com.qafzatalabtal.game (16:9 landscape, WebGL, audio, storage, Hotspot LAN WebSocket server).'
);
