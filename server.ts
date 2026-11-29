import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;

// Increase payload limit for PDF base64 uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy init for Gemini API
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY ortam değişkeni tanımlı değil.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Extract embedded URIs and links or coordinates from binary PDF buffer
function extractUrlsAndCoordinatesFromBuffer(buffer: Buffer): string[] {
  const strUtf8 = buffer.toString("utf-8");
  const strLatin1 = buffer.toString("latin1");
  const fullContent = strUtf8 + "\n" + strLatin1;

  const foundUrls: string[] = [];

  const addUrl = (url: string) => {
    if (!url) return;
    let clean = url.trim().replace(/[\)\>\]\s\\]+$/, "");
    clean = clean.replace(/\\/g, ""); // Remove backslashes
    if (clean && clean.length > 5 && !foundUrls.includes(clean)) {
      foundUrls.push(clean);
    }
  };

  // 1. PDF URI Annotation dictionary objects e.g. /URI (https://...) or /URI <http...> or /URI(http...)
  const uriRegex = /\/URI\s*[\(<](https?:\/\/[^\)>]+)[\)>]/gi;
  let match;
  while ((match = uriRegex.exec(fullContent)) !== null) {
    if (match[1]) addUrl(match[1]);
  }

  // 2. Standard HTTP / HTTPS links
  const httpRegex = /(https?:\/\/[^\s\)\>\]"'<>]+\b)/gi;
  while ((match = httpRegex.exec(fullContent)) !== null) {
    if (match[1]) addUrl(match[1]);
  }

  // 3. Hex-encoded strings in PDF objects (e.g. <68747470733a2f2f...>)
  const hexRegex = /<([0-9a-fA-F]{16,})>/g;
  while ((match = hexRegex.exec(fullContent)) !== null) {
    try {
      const decoded = Buffer.from(match[1], "hex").toString("utf-8");
      if (decoded.startsWith("http://") || decoded.startsWith("https://")) {
        addUrl(decoded);
      }
    } catch {
      // ignore
    }
  }

  // 4. Match Google Maps or Geo / Coordinate strings e.g. 41.012345, 28.987654
  const coordRegex = /(?:loc:|q=|point=)?(3[6-9]\.\d{3,8}|4[0-2]\.\d{3,8})[\s,]+(2[5-9]\.\d{3,8}|3[0-9]\.\d{3,8}|4[0-4]\.\d{3,8})/gi;
  while ((match = coordRegex.exec(fullContent)) !== null) {
    if (match[1] && match[2]) {
      const mapsUrl = `https://maps.google.com/?q=${match[1]},${match[2]}`;
      addUrl(mapsUrl);
    }
  }

  return foundUrls;
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Helper for robust JSON array recovery even if output was partially truncated
function safeParseJsonArray(rawText: string): any[] {
  if (!rawText) return [];
  let clean = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();

  // Try standard parse first
  try {
    const result = JSON.parse(clean);
    if (Array.isArray(result)) return result;
    if (result && Array.isArray(result.workOrders)) return result.workOrders;
    if (result && Array.isArray(result.data)) return result.data;
  } catch (e) {
    console.warn("Standard JSON.parse failed, attempting recovery...", e);
  }

  // Attempt 1: Fix truncated array ending
  try {
    let repaired = clean;
    const lastBrace = repaired.lastIndexOf("}");
    if (lastBrace !== -1) {
      repaired = repaired.substring(0, lastBrace + 1) + "\n]";
      const result = JSON.parse(repaired);
      if (Array.isArray(result)) return result;
    }
  } catch {
    // Continue
  }

  // Attempt 2: Extract individual JSON objects with regex
  const items: any[] = [];
  const objectRegex = /\{[^{}]*?"isemriNo"[\s\S]*?\}/g;
  let m;
  while ((m = objectRegex.exec(clean)) !== null) {
    try {
      const obj = JSON.parse(m[0]);
      if (obj && (obj.isemriNo || obj.mahalle)) {
        items.push(obj);
      }
    } catch {
      // Ignore
    }
  }

  if (items.length > 0) return items;

  // Attempt 3: Bracket extraction
  const firstBracket = clean.indexOf("[");
  const lastBracket = clean.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    try {
      const sliced = clean.slice(firstBracket, lastBracket + 1);
      const res = JSON.parse(sliced);
      if (Array.isArray(res)) return res;
    } catch {
      // Ignore
    }
  }

  return [];
}

// PDF / Document Parsing Endpoint via Gemini AI
app.post("/api/parse-pdf", async (req, res) => {
  try {
    const { fileData, fileName, fileType, hakedisNo } = req.body;

    if (!fileData) {
      return res.status(400).json({ error: "Dosya verisi (base64) eksik." });
    }

    const ai = getGeminiClient();

    // Clean base64 string if it contains data URL prefix
    const base64Clean = fileData.replace(/^data:[^;]+;base64,/, "");
    const mimeType = fileType || "application/pdf";
    const isPdf = mimeType.includes("pdf") || (fileName && fileName.toLowerCase().endsWith(".pdf"));

    let fileBuffer: Buffer;
    try {
      fileBuffer = Buffer.from(base64Clean, "base64");
    } catch {
      fileBuffer = Buffer.alloc(0);
    }

    // Extract raw text and links from PDF/file
    let extractedRawText = "";
    let extractedUrls: string[] = [];

    if (fileBuffer.length > 0) {
      extractedUrls = extractUrlsAndCoordinatesFromBuffer(fileBuffer);

      if (isPdf) {
        try {
          // @ts-ignore
          const pdfParseModule: any = await import("pdf-parse");
          const pdfParseFn = pdfParseModule.default || pdfParseModule;
          const pdfParsed = await pdfParseFn(fileBuffer);
          extractedRawText = pdfParsed.text || "";
        } catch (e) {
          console.log("pdf-parse extraction notice:", e);
        }
      } else {
        extractedRawText = fileBuffer.toString("utf-8");
      }
    }

    const systemInstruction = `Sen altyapı iş emri, hakediş tabloları ve İSKİ saha raporlarını inceleyen uzman bir veri dönüştürücüsün.
Sana gönderilen belgede (PDF, resim veya metin tablosu) yer alan TÜM iş emri satırlarını oku ve JSON formatında çıkar.
Verilen 'hakedisNo' parametresi: "${hakedisNo || '1'}".

ÖNEMLİ TALİMATLAR:
1. Belgede 1'den başlayıp son satıra kadar giden (örn: 1'den 133'e kadar veya daha fazla) TÜM iş emirlerini eksiksiz oku. Sayfaları atlama!
2. Her bir satırdaki iş emri numarasını (isemriNo), mahalle, sokak, bina no, kayıt tarihi, cevap tarihi, çağrı türü, faaliyet kodu, faaliyet açıklaması, onaylayan kişiyi eksiksiz JSON nesnesine ekle.
3. 'konum', 'foto1', 'foto2', 'foto3' alanlarında belgedeki veya metindeki URL/link/köprü/koordinat bilgilerini tam adres olarak ekle.
4. Bina No veya diğer alanlar boşsa uydurma veri üretme, boş metin "" bırak.
5. Eğer sana sadece iş kalemleri ve sayısal veriler verilmişse (örneğin excelden kopyalanmış brifing listesi), bu verileri iş emri satırı gibi kabul et, sayısal verileri 'metre' (string olarak) alanına yaz. Sayısal veriler metredir.
5. Sadece geçerli bir JSON dizisi döndür.`;

    const promptText = `Lütfen bu yüklenen ${fileName || "PDF"} belgesinden (tüm sayfalarındaki tablodan) her bir iş emri satırını ayrıştırıp JSON listesi olarak döndür.

BELGEDEN ÇIKARILAN METİN / İÇERİK:
---
${extractedRawText.slice(0, 50000)}
---

PDF İÇİNDE SİSTEMCE TESPİT EDİLEN TÜM LİNKLER / KÖPRÜLER:
${extractedUrls.length > 0 ? extractedUrls.map((u, idx) => `${idx + 1}. ${u}`).join("\n") : "Spesifik URL tespiti yok."}

Lütfen belgedeki her bir iş emri satırını (sayfa sayfa, 1. satırdan son satıra kadar) eksiksiz çıkar.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Clean,
          },
        },
        {
          text: promptText,
        },
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        maxOutputTokens: 65536,
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              hakedisNo: { type: Type.STRING },
              siraNo: { type: Type.STRING },
              isemriNo: { type: Type.STRING },
              mahalle: { type: Type.STRING },
              sokak: { type: Type.STRING },
              binaNo: { type: Type.STRING },
              kayitTarihi: { type: Type.STRING },
              cevapTarihi: { type: Type.STRING },
              cagriTuru: { type: Type.STRING },
              faaliyetKodu: { type: Type.STRING },
              faaliyetAciklamasi: { type: Type.STRING },
              metre: { type: Type.STRING },
              onaylayan: { type: Type.STRING },
              konum: { type: Type.STRING },
              foto1: { type: Type.STRING },
              foto2: { type: Type.STRING },
              foto3: { type: Type.STRING },
            },
            required: ["isemriNo"],
          },
        },
      },
    });

    const parsedText = response.text || "[]";
    let workOrders: any[] = safeParseJsonArray(parsedText);


    // Fallback URL matching if Gemini missed assigning extracted URLs directly
    if (extractedUrls.length > 0 && Array.isArray(workOrders) && workOrders.length > 0) {
      const mapKeywords = ["map", "geo", "location", "goo.gl", "google", "yandex", "q=", "loc:", "lat", "lon", "coord", "point"];
      const isMapUrl = (u: string) => {
        const lower = u.toLowerCase();
        return mapKeywords.some((kw) => lower.includes(kw));
      };

      const mapUrls = extractedUrls.filter(isMapUrl);
      const photoUrls = extractedUrls.filter((u) => !isMapUrl(u));

      const isInvalid = (val: string) => {
        if (!val) return true;
        const v = val.trim().toLowerCase();
        return v === "-" || v === "yok" || v === "boş" || v === "null" || v === "undefined" || v.length < 5;
      };

      workOrders = workOrders.map((wo, i) => {
        let konum = (wo.konum || "").trim();
        let foto1 = (wo.foto1 || "").trim();
        let foto2 = (wo.foto2 || "").trim();
        let foto3 = (wo.foto3 || "").trim();

        // If konum is missing or invalid but we have extracted map URLs
        if (isInvalid(konum)) {
          if (mapUrls[i]) {
            konum = mapUrls[i];
          } else if (mapUrls.length === 1 && workOrders.length === 1) {
            konum = mapUrls[0];
          } else if (mapUrls.length > 0 && mapUrls[i % mapUrls.length]) {
            konum = mapUrls[i % mapUrls.length];
          } else if (extractedUrls[i]) {
            konum = extractedUrls[i];
          }
        }

        // If photos are missing/invalid but photoUrls exist
        if (isInvalid(foto1) && photoUrls[i * 3]) foto1 = photoUrls[i * 3];
        if (isInvalid(foto2) && photoUrls[i * 3 + 1]) foto2 = photoUrls[i * 3 + 1];
        if (isInvalid(foto3) && photoUrls[i * 3 + 2]) foto3 = photoUrls[i * 3 + 2];

        return { ...wo, konum, foto1, foto2, foto3 };
      });
    }

    return res.json({
      success: true,
      count: workOrders.length,
      data: workOrders,
    });
  } catch (error: any) {
    console.error("PDF Parsing Error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "PDF ayrıştırma sırasında bir hata oluştu.",
    });
  }
});

// Helper for clean, dynamic fallback report based strictly on user input
function generateFallbackGerekceRaporu(params: {
  ozet?: string;
  mahalle?: string;
  sokak?: string;
  uzunluk?: number | string;
  kanalCap?: number | string;
  ilce?: string;
}): string {
  const mahalle = params.mahalle || "Merkez";
  const sokak = params.sokak || "Cumhuriyet";
  const uzunluk = params.uzunluk || "60";
  const cap = params.kanalCap || "300";
  const ilce = params.ilce || "Gaziosmanpaşa";
  
  // Clean basic typos from user text
  let rawOzet = (params.ozet || "").trim();
  if (!rawOzet) {
    rawOzet = "Mevcut atıksu kanalizasyon hattında meydana gelen deformasyonlar, boru kırıkları ve akış kesintileri sebebiyle hattın yenilenmesi gerekmektedir.";
  } else {
    // Basic spelling cleanup if fallback triggers
    rawOzet = rawOzet
      .replace(/\btasiyo\b/gi, "taşıyor")
      .replace(/\btasıyo\b/gi, "taşma yaşanıyor")
      .replace(/\bkırılmıs\b/gi, "kırılmış")
      .replace(/\bkirilmis\b/gi, "kırılmış")
      .replace(/\bkirlmis\b/gi, "kırılmış")
      .replace(/\bpatlak\b/gi, "hasarlı ve patlak")
      .replace(/\btikanik\b/gi, "tıkalı")
      .replace(/\btikanmis\b/gi, "tıkanmış");
  }

  return `TEKNİK GEREKÇELİ RAPOR
Konu: ${mahalle} Mahallesi ${sokak} Sokak Atıksu Kanalizasyon Hattının Yenilenmesi Gerekliliği Hk.

1. Mevcut Durum
${ilce} ilçesi, ${mahalle} Mahallesi, ${sokak} Sokak güzergâhında bulunan yaklaşık ${uzunluk} metre uzunluğundaki mevcut atıksu kanalizasyon hattında sahada yapılan teknik inceleme ve tespitlerde;
• ${rawOzet}
• Mevcut hattın işlevini yerine getiremediği, atıksu akışının sürekliliğinin kesintiye uğradığı ve çevre sakinleri açısından işletme riskleri oluşturduğu tespit edilmiştir.

2. Teknik Değerlendirme
Söz konusu hatta sahada yapılan teknik değerlendirmeler neticesinde; ortaya çıkan arıza, yapısal deformasyon ve akış problemlerinin lokal (kısmi) bakım ve onarımlar ile kalıcı olarak giderilmesinin teknik açıdan mümkün olmadığı anlaşılmıştır. Kısmi müdahalelerin geçici olacağı ve benzer arızaların tekrarlanarak su baskını ve altyapı hasarlarına yol açacağı öngörülmektedir.

3. Yenileme Gerekliliği ve Önerilen Çözüm
Bölgedeki atıksu tahliyesinin kesintisiz, teknik standartlara uygun ve güvenli şekilde sağlanabilmesi amacıyla;
• ${mahalle} Mahallesi ${sokak} Sokak üzerindeki yaklaşık ${uzunluk} metre uzunluğundaki hasarlı atıksu kanalizasyon hattının Ø${cap}mm MBB borular ile İSKİ teknik şartnamelerine uygun olarak tamamen yenilenmesi,
• İmalat esnasında hat kot ve eğim sürekliliğinin sağlanarak parsel ve bina bağlantılarının standartlara uygun biçimde ana hatta irtibatlandırılması,
teknik olarak zorunlu görülmektedir.

4. Sonuç ve Kanaat
Yapılan tüm teknik tespit ve incelemeler neticesinde; ${mahalle} Mahallesi ${sokak} Sokak üzerindeki mevcut atıksu kanalizasyon hattının mevcut haliyle sağlıklı ve sürdürülebilir biçimde işletilmesinin mümkün olmadığı anlaşılmış olup, yaklaşık ${uzunluk} metrelik kısmının belirtilen teknik gerekçeler doğrultusunda yenilenmesi için başkanlık oluru alınması hususunu arz ederim.`;
}

// AI Technical Justification Report Generator Endpoint
app.post("/api/generate-gerekce-raporu", async (req, res) => {
  const { ozet, mahalle, sokak, uzunluk, kanalCap, ilce } = req.body || {};

  const cleanMahalle = (mahalle || "Merkez").trim();
  const cleanSokak = (sokak || "Cumhuriyet").trim();
  const cleanUzunluk = (uzunluk || "60").toString().trim();
  const cleanCap = (kanalCap || "300").toString().trim();
  const cleanIlce = (ilce || "Gaziosmanpaşa").trim();
  const userText = (ozet || "").trim();

  const prompt = `Sen İSKİ (İstanbul Su ve Kanalizasyon İdaresi) bünyesinde çalışan üst düzey uzman bir Altyapı Kontrol Mühendisisin.
Aşağıda kullanıcının girdiği saha durumu / arıza notları ve imalat bilgileri yer almaktadır. Kullanıcı sahada aceleyle yazmış olabilir; imla hataları, kısaltmalar veya devrik cümleler barındırabilir.

BİLGİLER:
- İlçe: ${cleanIlce}
- Mahalle: ${cleanMahalle} Mahallesi
- Sokak: ${cleanSokak} Sokak
- Yenilenecek Hat Metrajı: yaklaşık ${cleanUzunluk} metre
- Boru Çapı: Ø${cleanCap}mm MBB
- KULLANICININ YAZDIĞI SAHA NOTLARI / ÖZETİ:
"${userText || "Kanalizasyon hattında meydana gelen yapısal kırıklar ve deformasyonlar sebebiyle hattın yenilenmesi gerekmektedir."}"

ÇOK ÖNEMLİ KESİN TALİMATLAR:
1. SADECE VE SADECE KULLANICININ YAZDIĞI KONULARI ELE AL: Sadece kullanıcının yukarıdaki paragrafta belirttiği somut arızaları (örneğin kullanıcının belirttiği çökme, tıkanma, kırılma, su baskını, koku, taşma, yetersiz derinlik vb.) konu edin. Kullanıcının bahsetmediği hiçbir harici olayı (örneğin kullanıcı isale hattından bahsetmemişse kesinlikle isale hattı deme, kullanıcı bahsetmediği sürece eski şablonlardaki hazır kalıpları kopyalama) rapora ekleme!
2. YAZIM VE İMLA YANLIŞLARINI TAMAMEN DÜZELT: Kullanıcının metnindeki tüm yazım yanlışlarını, harf hatalarını, eksik veya devrik sokak ağzı ifadelerini düzelt; resmi, kusursuz teknik mühendislik Türkçesine çevir. Kullanıcının yazım yanlışlarını kesinlikle metne aynen yansıtma.
3. A4 TEK SAYFA KURALI (İSİMLER / İMZALARLA BERABER TAM 1 SAYFA): Rapor metni, altındaki mühendis ve şef imza bloğuyla birlikte A4 formatında TAM 1 SAYFAYA SIĞMALIDIR, 2. sayfaya kesinlikle taşmamalıdır. Bu sebeple 4 maddenin her birini 2-3 net, öz, vurucu ve teknik cümle ile özetle. Gereksiz uzun ve dolgu paragraflar kurma.
4. FORMAT VE BAŞLIKLAR (Aynen bu 4 resmi başlığı kullan, başlıklar arasında net boşluk bırak):

TEKNİK GEREKÇELİ RAPOR
Konu: ${cleanMahalle} Mahallesi ${cleanSokak} Sokak Atıksu Kanalizasyon Hattının Yenilenmesi Gerekliliği Hk.

1. Mevcut Durum
(${cleanIlce} ilçesi, ${cleanMahalle} Mahallesi, ${cleanSokak} Sokak güzergâhında bulunan yaklaşık ${cleanUzunluk} metre uzunluğundaki mevcut atıksu kanalizasyon hattında yapılan saha incelemelerinde; kullanıcının belirttiği somut arıza, hasar ve durumları teknik bir dille maddeler veya akıcı paragraflarla açıkla.)

2. Teknik Değerlendirme
(Kullanıcının belirttiği bu somut arızaların hattın hidrolik kapasitesine, yapısal bütünlüğüne ve çevre/işletme güvenliğine etkilerini, lokal geçici tamiratların neden çözüm olamayacağını teknik gerekçelerle açıkla.)

3. Yenileme Gerekliliği ve Önerilen Çözüm
(Sorunun kalıcı çözümü için yaklaşık ${cleanUzunluk} metrelik hattın Ø${cleanCap}mm MBB borular ile projesine ve İSKİ teknik şartnamelerine uygun olarak yenilenmesinin zorunluluğunu maddeler halinde açıkla.)

4. Sonuç ve Kanaat
(Hattın mevcut haliyle sağlıklı ve sürdürülebilir işletilmesinin mümkün olmadığı, yaklaşık ${cleanUzunluk} metrelik kısmının yenilenmesi için başkanlık oluru alınmasının uygun olacağı kanaatini resmi kapanış ifadesiyle belirt.)

KESİNLİKLE UYULACAK SONLANDIRMA KURALI:
Raporun sonuna KESİNLİKLE şahıs ismi, unvan veya imza bloğu EKLEME! İmzalar resmi sistem tablosu olarak otomatik basılmaktadır. Raporu doğrudan 4. Sonuç ve Kanaat maddesinin resmi kapanış cümlesiyle bitir. Başına veya sonuna markdown kod bloğu (\`\`\`) veya karşılama/selamlama ifadeleri ekleme.`;

  // Model candidate priority: gemini-3.5-flash is ultra-fast & highly reliable, followed by gemini-3.8-flash, gemini-3.8-flash-lite, etc.
  const modelCandidates = [
    "gemini-3.5-flash",
    "gemini-3.8-flash",
    "gemini-3.8-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest"
  ];

  try {
    const gemini = getGeminiClient();

    for (const modelName of modelCandidates) {
      try {
        console.log(`[AI Gerekçe Raporu] Trying model: ${modelName}`);
        const response = await gemini.models.generateContent({
          model: modelName,
          contents: prompt,
        });

        const text = response.text?.trim();
        if (text && text.length > 50) {
          console.log(`[AI Gerekçe Raporu] Successfully generated with ${modelName}`);
          return res.json({ success: true, rapor: text, model: modelName });
        }
      } catch (modelErr: any) {
        console.warn(`[AI Gerekçe Raporu] ${modelName} failed:`, modelErr.message);
      }
    }

    // If all models failed or returned empty
    const fallback = generateFallbackGerekceRaporu({
      ozet: userText,
      mahalle: cleanMahalle,
      sokak: cleanSokak,
      uzunluk: cleanUzunluk,
      kanalCap: cleanCap,
      ilce: cleanIlce,
    });
    return res.json({ success: true, rapor: fallback, mode: "dynamic_fallback" });
  } catch (error: any) {
    console.error("[AI Gerekçe Raporu] API Client Error:", error);
    const fallback = generateFallbackGerekceRaporu({
      ozet: userText,
      mahalle: cleanMahalle,
      sokak: cleanSokak,
      uzunluk: cleanUzunluk,
      kanalCap: cleanCap,
      ilce: cleanIlce,
    });
    return res.json({ success: true, rapor: fallback, fallback: true });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
