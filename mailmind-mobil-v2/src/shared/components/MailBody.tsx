// MailBody — mail gövdesini akıllıca render eder.
//   - bodyHtml varsa: WebView (auto-height) ile HTML; viewport + responsive CSS sarmalayıcı
//   - yoksa: bodyText veya snippet → paragraf bazlı <Text>
//
// HTML iframe/script/external-form gibi riskli unsurları olduğu gibi yükler ama
// WebView default `originWhitelist` ['*'] olduğu için tarayıcı sandbox'ı yeterli.
// XSS sınırı: gerçek tıklama yok; navigation engellenir (onShouldStartLoadWithRequest).

import { useMemo, useState } from 'react';
import { View, Text, Platform, Linking } from 'react-native';
import { usePalette } from '../theme/ThemeProvider';

// react-native-webview yalnızca native ortamda var. Web'de import edilirse build
// patlamasın diye dinamik fallback yap.
let WebView: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  WebView = require('react-native-webview').WebView;
} catch {
  WebView = null;
}

function wrapHtml(raw: string, isDark: boolean, fg: string, bg: string, linkColor: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=2, user-scalable=yes" />
<style>
  html, body { margin:0; padding:0; background:${bg}; color:${fg}; font-family: -apple-system, system-ui, sans-serif; font-size:15px; line-height:1.5; }
  body { padding:16px 20px; word-wrap:break-word; }
  img, video, iframe, table { max-width:100% !important; height:auto !important; }
  table { border-collapse:collapse; }
  a { color:${linkColor}; }
  pre, code { white-space:pre-wrap; word-break:break-word; }
  blockquote { border-left:3px solid ${isDark ? '#444' : '#ddd'}; margin:8px 0; padding:4px 12px; color:${isDark ? '#bbb' : '#555'}; }
  * { max-width:100% !important; }
</style>
</head>
<body>${raw}
<script>
  function postH() {
    var h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(String(h));
  }
  // İlk yükleme + resimler yüklendikçe boyut yeniden bildirilir
  window.addEventListener('load', postH);
  setTimeout(postH, 100);
  setTimeout(postH, 500);
  setTimeout(postH, 1500);
  document.querySelectorAll('img').forEach(function(img){ img.addEventListener('load', postH); img.addEventListener('error', postH); });
</script>
</body></html>`;
}

export function MailBody({
  bodyHtml, bodyText, snippet,
}: {
  bodyHtml?: string | null;
  bodyText?: string | null;
  snippet?: string | null;
}) {
  const p = usePalette();
  const [height, setHeight] = useState(120);

  const html = bodyHtml && bodyHtml.trim().length > 0 ? bodyHtml : null;

  const wrapped = useMemo(() => {
    if (!html) return null;
    const isDark = p.bg !== '#ffffff' && p.bg !== '#FFFFFF';
    return wrapHtml(html, isDark, p.fg, p.bg, p.ai);
  }, [html, p.fg, p.bg, p.ai]);

  // Native + WebView var ve HTML var → WebView render
  if (html && wrapped && WebView && Platform.OS !== 'web') {
    return (
      <View style={{ height, backgroundColor: p.bg }}>
        <WebView
          originWhitelist={['*']}
          source={{ html: wrapped }}
          style={{ flex: 1, backgroundColor: p.bg }}
          onMessage={(e: any) => {
            const h = parseInt(e.nativeEvent.data, 10);
            if (h && !isNaN(h) && h > 50 && h < 20000) setHeight(h + 32);
          }}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          javaScriptEnabled
          domStorageEnabled
          // Mail içindeki linkleri tarayıcıda aç, WebView içinde navigate etme
          onShouldStartLoadWithRequest={(req: any) => {
            if (req.url === 'about:blank' || req.url.startsWith('data:')) return true;
            if (/^https?:/.test(req.url)) {
              void Linking.openURL(req.url).catch(() => {});
              return false;
            }
            return false;
          }}
        />
      </View>
    );
  }

  // Web platform veya HTML yok → düz metin fallback
  const txt = (bodyText ?? snippet ?? '').trim();
  if (!txt) {
    return (
      <View style={{ paddingHorizontal: 24, paddingVertical: 12 }}>
        <Text style={{ color: p.fgMute, fontSize: 13 }}>İçerik yok.</Text>
      </View>
    );
  }
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8 }}>
      {txt.split(/\n{2,}/).map((para, i) => (
        <Text key={i} style={{ fontSize: 14.5, lineHeight: 22, color: p.fg, marginBottom: 12 }}>{para}</Text>
      ))}
    </View>
  );
}
