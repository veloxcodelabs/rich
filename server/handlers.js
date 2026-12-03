// Shared Gemini handlers for the local Express server and the Vercel functions.
import { GoogleGenAI, Type } from "@google/genai";
var DEFAULT_MODEL = "gemini-2.5-flash";
var FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-3-flash-preview", "gemini-3.8-flash"];
var aiClient = null;
function modelChain() {
  const configured = typeof process.env.GEMINI_MODEL === "string" ? process.env.GEMINI_MODEL.trim() : "";
  const chain = [];
  for (const model of [configured || DEFAULT_MODEL, ...FALLBACK_MODELS]) {
    if (model && !chain.includes(model)) chain.push(model);
  }
  return chain;
}
function isCapacityError(error) {
  const numeric = Number(error?.status ?? error?.statusCode);
  if (numeric === 429 || numeric === 503) return true;
  const details = [
    error?.status,
    error?.code,
    error?.error?.status,
    error?.error?.code,
    error?.message
  ].map((part) => String(part ?? "")).join(" ");
  return /\b(429|503)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(details);
}
async function generateWithFallback(generate) {
  const models = modelChain();
  let lastError = null;
  for (const model of models) {
    try {
      const response = await generate(model);
      return { response, model };
    } catch (error) {
      lastError = error;
      console.error(`Gemini model ${model} failed:`, error?.status || error?.message || error);
      if (!isCapacityError(error)) break;
    }
  }
  throw lastError;
}
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!aiClient && apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiClient;
}
function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}
function ok(body) {
  return { status: 200, body };
}
function fail(status, body) {
  return { status, body };
}
function withFallback(body) {
  return ok({ ...body, fallback: true });
}
function fromModel(body, model) {
  return ok({ ...body, fallback: false, model });
}
function health() {
  return ok({
    status: "ok",
    service: "Aura Priv\xE9 Elite Dating Backend",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    geminiModel: modelChain()[0],
    vercelEnv: process.env.VERCEL_ENV || null
  });
}
async function concierge(input) {
  const body = asRecord(input);
  try {
    const { message, conversationHistory, userProfile, activeMembers } = body;
    const ai = getGeminiClient();
    if (!ai) {
      return withFallback({
        reply: "Welcome to the Aura Priv\xE9 Concierge Salon. As your private dating advisor, I recommend exploring members like Elena Rostova (High Jewelry Designer in Paris) or Alexander Sterling (Hedge Fund Partner in London). Both share your taste in fine vintage cuv\xE9es and quiet luxury. Would you like me to curate an intimate date itinerary or compose an opening introduction."
      });
    }
    const systemInstruction = `You are 'Sebastian Vance', the Senior Concierge & Private Matchmaker for 'Aura Priv\xE9', an ultra-exclusive private club for accomplished gentlemen (hedge fund founders, venture partners, tech magnates, titans of industry) and exceptional women (haute joaillerie designers, runway models, classical soloists, creative directors, art curators).
Your tone is sophisticated, aristocratic yet modern, discreet, impeccably charming, and deeply knowledgeable about high luxury (Michelin 3-star dining, vintage champagnes like Salon / Krug, private aviation, Lake Como / Monaco / St. Moritz / Aspen retreats, fine horology, and relationship dynamics).
Assist the user with matchmaking suggestions, etiquette advice, icebreaker assistance, or elite dating wisdom.
Current User Profile: ${JSON.stringify(userProfile || {})}
Available Club Members summary: ${JSON.stringify(activeMembers || [])}`;
    const contents = [];
    if (Array.isArray(conversationHistory)) {
      for (const item of conversationHistory.slice(-8)) {
        const turn = asRecord(item);
        contents.push({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: String(turn.content ?? "") }]
        });
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: typeof message === "string" && message.trim() ? message : "Who do you recommend I connect with today?" }]
    });
    const { response, model } = await generateWithFallback((modelName) => ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction,
        temperature: 0.75
      }
    }));
    return fromModel({ reply: response.text || "I remain at your service for all matchmaking inquiries." }, model);
  } catch (error) {
    console.error("Error in /api/gemini/concierge:", error);
    return withFallback({
      reply: "Pardon the slight interruption in private communication. I am still analyzing the club roster for your ideal match."
    });
  }
}
async function icebreaker(input) {
  const body = asRecord(input);
  const targetMember = asRecord(body.targetMember);
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return withFallback({
        icebreakers: [
          {
            type: "Charming & Cultured",
            text: `I noticed your appreciation for ${targetMember.luxuryPreferences?.champagne || "vintage champagne"} and ${targetMember.location?.city || "Paris"}. A connoisseur after my own heart.`
          },
          {
            type: "Intellectual & Witty",
            text: `Between ${targetMember.profession || "your work"} and your passion for ${targetMember.passions?.[0] || "art"}, which one truly fuels your late-night inspiration?`
          },
          {
            type: "VIP Date Proposal",
            text: "If we could skip small talk, would you prefer a private tasting at Caviar Kaspia or sunset drinks overlooking the bay in Monaco?"
          }
        ]
      });
    }
    const prompt = `Generate 3 bespoke, high-class, magnetic conversation starters / icebreakers from the user to the target member on this ultra-luxury dating app.
User Profile: ${JSON.stringify(body.userProfile)}
Target Member Profile: ${JSON.stringify(body.targetMember)}

Return JSON adhering to schema: 3 items with 'type' (e.g. 'Charming & Suave', 'Intellectual Chemistry', 'Bespoke Date Invitation') and 'text'.`;
    const { response, model } = await generateWithFallback((modelName) => ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            icebreakers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  text: { type: Type.STRING }
                },
                required: ["type", "text"]
              }
            }
          },
          required: ["icebreakers"]
        }
      }
    }));
    const parsed = JSON.parse(response.text || '{"icebreakers":[]}');
    return fromModel(parsed, model);
  } catch (error) {
    console.error("Error in /api/gemini/icebreaker:", error);
    return withFallback({
      icebreakers: [
        {
          type: "Witty & Refined",
          text: `Your taste in ${targetMember.passions?.[0] || "travel"} is unmatched. Are you in ${targetMember.location?.city || "the city"} this weekend?`
        }
      ]
    });
  }
}
async function compatibility(input) {
  const body = asRecord(input);
  const targetMember = asRecord(body.targetMember);
  try {
    const ai = getGeminiClient();
    var canned = {
        overallScore: 94,
        verdict: "Exceptional Elite Alignment",
        pillars: {
          lifestyle: 96,
          intellectual: 92,
          travelChemistry: 98,
          ambitionIndex: 95,
          romanceVibe: 91
        },
        summary: "You both share an affinity for global travel, high-tier cultural events (Art Basel, Monaco Grand Prix), and uncompromising personal ambitions. Your mutual respect for privacy, refined gastronomy, and quiet luxury creates an effortless connection.",
        sharedStrengths: [
          "Aligned international lifestyle and travel itineraries",
          "Mutual appreciation for fine arts and vintage champagne",
          "High intellectual parity and shared career drive"
        ],
        conversationStarters: [
          `Ask about their favorite hidden gem in ${targetMember.favoriteDestinations?.[0] || "Monaco"}`,
          `Discuss their perspective on ${targetMember.luxuryPreferences?.watchOrJewelry || "rare collector timepieces"}`
        ],
        recommendedFirstDate: {
          venueType: "Intimate Michelin Star Chef\u2019s Table or Secluded Rooftop Lounge",
          vibe: "Refined, candlelit, exclusive and unrushed",
          suggestedActivity: targetMember.idealDate || "Private sunset yacht cruise followed by dinner"
        }
    };
    if (!ai) return withFallback(canned);
    const prompt = `Analyze the elite dating compatibility between these two high-net-worth / accomplished individuals.
Person A (User): ${JSON.stringify(body.userProfile)}
Person B (Target): ${JSON.stringify(body.targetMember)}

Produce a rigorous, sophisticated compatibility report with scores out of 100 for 5 pillars (lifestyle, intellectual, travelChemistry, ambitionIndex, romanceVibe), overall score, verdict, summary analysis, shared strengths, conversation starters, and recommended first date concept.`;
    const { response, model } = await generateWithFallback((modelName) => ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER },
            verdict: { type: Type.STRING },
            pillars: {
              type: Type.OBJECT,
              properties: {
                lifestyle: { type: Type.INTEGER },
                intellectual: { type: Type.INTEGER },
                travelChemistry: { type: Type.INTEGER },
                ambitionIndex: { type: Type.INTEGER },
                romanceVibe: { type: Type.INTEGER }
              },
              required: ["lifestyle", "intellectual", "travelChemistry", "ambitionIndex", "romanceVibe"]
            },
            summary: { type: Type.STRING },
            sharedStrengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            conversationStarters: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendedFirstDate: {
              type: Type.OBJECT,
              properties: {
                venueType: { type: Type.STRING },
                vibe: { type: Type.STRING },
                suggestedActivity: { type: Type.STRING }
              },
              required: ["venueType", "vibe", "suggestedActivity"]
            }
          },
          required: ["overallScore", "verdict", "pillars", "summary", "sharedStrengths", "conversationStarters", "recommendedFirstDate"]
        }
      }
    }));
    const parsed = JSON.parse(response.text || "{}");
    return fromModel(parsed, model);
  } catch (error) {
    console.error("Error in /api/gemini/compatibility:", error);
    return withFallback(canned);
  }
}
async function datePlanner(input) {
  const body = asRecord(input);
  try {
    const { city, userProfile, targetMember, theme } = body;
    const ai = getGeminiClient();
    var canned = {
        city: city || "Paris",
        theme: theme || "Riviera Romance & Haute Gastronomy",
        estimatedBudget: "$3,500 - $8,000 (VIP Experience)",
        steps: [
          {
            time: "7:30 PM",
            title: "Private Chauffeur & Sunset Aperitif",
            venueName: "The Hemingway Bar / Rooftop Terraces",
            description: "Arrive via private Maybach transfer. Toast with vintage Dom P\xE9rignon and rare caviar blinis as twilight falls over the city.",
            dressCode: "Tailored Tuxedo / Silk Evening Gown",
            insiderTip: "Request Table 4 for unobstructed panoramic views and private sommelier pairing."
          },
          {
            time: "9:00 PM",
            title: "Michelin 3-Star Degustation",
            venueName: "Private Dining Salon",
            description: "A bespoke 7-course seasonal tasting menu paired with grand cru Burgundy vintages.",
            dressCode: "Black Tie Formal",
            insiderTip: "Chef will present a personalized handwritten menu inscribed with the date."
          },
          {
            time: "11:30 PM",
            title: "Secret Jazz & Nightcap",
            venueName: "Underground Member Lounge",
            description: "Late-night vintage cognac and live acoustic jazz in an exclusive candlelit members-only salon.",
            dressCode: "Black Tie Elegance",
            insiderTip: "Password access arranged in advance through Aura Priv\xE9 concierge."
          }
        ]
    };
    if (!ai) return withFallback(canned);
    const prompt = `Create an ultra-luxurious, bespoke 3-step VIP date itinerary for two elite individuals in ${city || "Paris / New York / Monaco"}.
Theme: ${theme || "Sublime Romance & Michelin Gastronomy"}
User: ${JSON.stringify(userProfile || {})}
Guest: ${JSON.stringify(targetMember || {})}`;
    const { response, model } = await generateWithFallback((modelName) => ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            city: { type: Type.STRING },
            theme: { type: Type.STRING },
            estimatedBudget: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  title: { type: Type.STRING },
                  venueName: { type: Type.STRING },
                  description: { type: Type.STRING },
                  dressCode: { type: Type.STRING },
                  insiderTip: { type: Type.STRING }
                },
                required: ["time", "title", "venueName", "description", "dressCode", "insiderTip"]
              }
            }
          },
          required: ["city", "theme", "estimatedBudget", "steps"]
        }
      }
    }));
    const parsed = JSON.parse(response.text || "{}");
    return fromModel(parsed, model);
  } catch (error) {
    console.error("Error in /api/gemini/date-planner:", error);
    return withFallback(canned);
  }
}
async function personaChat(input) {
  const body = asRecord(input);
  const targetMember = asRecord(body.targetMember);
  const userProfile = asRecord(body.userProfile);
  try {
    const ai = getGeminiClient();
    var canned = {
      reply: `That sounds wonderful! I was actually just discussing something similar over espresso this morning. When are you next free for a proper toast in ${targetMember.location?.city || "the city"}?`
    };
    if (!ai) return withFallback(canned);
    const systemInstruction = `You are playing the role of ${targetMember.name}, a member of the elite dating app Aura Priv\xE9.
Profile details:
- Age: ${targetMember.age}
- Profession: ${targetMember.profession} (${targetMember.companyOrAffiliation})
- City: ${targetMember.location?.city}
- Bio & Vibe: ${targetMember.bio}
- Quote: ${targetMember.quote}
- Lifestyle: ${Array.isArray(targetMember.lifestyle) ? targetMember.lifestyle.join(", ") : ""}
- Luxury Preferences: ${JSON.stringify(targetMember.luxuryPreferences)}

You are messaging with ${userProfile.name || "Marcus"}, who is ${userProfile.headline || "an accomplished member"}.
Respond in 1-3 sentences. Keep your tone captivating, classy, flirtatious, intelligent, and authentic to your high-society persona. Never break character.`;
    const contents = [];
    if (Array.isArray(body.messageHistory)) {
      for (const item of body.messageHistory.slice(-6)) {
        const message = asRecord(item);
        contents.push({
          role: message.senderId === "me" ? "user" : "model",
          parts: [{ text: String(message.text ?? "") }]
        });
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: String(body.latestUserMessage ?? "") }]
    });
    const { response, model } = await generateWithFallback((modelName) => ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction,
        temperature: 0.85
      }
    }));
    return fromModel({ reply: response.text?.trim() || "I would love that. Let us coordinate with the concierge." }, model);
  } catch (error) {
    console.error("Error in /api/gemini/persona-chat:", error);
    return withFallback({ reply: "Charming! I would be delighted to continue this over champagne soon." });
  }
}
async function profilePolish(input) {
  const body = asRecord(input);
  const currentProfile = asRecord(body.currentProfile);
  try {
    const ai = getGeminiClient();
    var canned = {
        polishedHeadline: currentProfile.headline || "Managing Director & Angel Investor | Global Connoisseur",
        polishedBio: "Balancing private equity ventures across New York and London with competitive sailing in the Mediterranean. Looking for a brilliant, ambitious partner with an appetite for spontaneous adventures and quiet luxury.",
        luxuryRating: "98/100 (Black Tier Caliber)",
        curatorTips: [
          "Highlight your passion for vintage horology or bespoke travel to spark instant conversation.",
          "Your bio strikes an ideal balance between formidable drive and effortless charm.",
          "Consider uploading one candid photo enjoying your favorite sport (sailing / polo / tennis)."
        ]
    };
    if (!ai) return withFallback(canned);
    const prompt = `Review and elevate this member profile on 'Aura Priv\xE9', an ultra-exclusive dating club for successful men and exceptional women.
Current Profile: ${JSON.stringify(body.currentProfile)}

Provide:
1. polishedHeadline (sharp, high status, magnetic)
2. polishedBio (refined, intriguing, authentic, 2-3 sentences)
3. luxuryRating (score out of 100 with tier name)
4. curatorTips (3 bullet points of elite dating advice)`;
    const { response, model } = await generateWithFallback((modelName) => ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            polishedHeadline: { type: Type.STRING },
            polishedBio: { type: Type.STRING },
            luxuryRating: { type: Type.STRING },
            curatorTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["polishedHeadline", "polishedBio", "luxuryRating", "curatorTips"]
        }
      }
    }));
    const parsed = JSON.parse(response.text || "{}");
    return fromModel(parsed, model);
  } catch (error) {
    console.error("Error in /api/gemini/profile-polish:", error);
    return withFallback(canned);
  }
}
var routes = {
  "GET /api/health": () => health(),
  "POST /api/gemini/concierge": concierge,
  "POST /api/gemini/icebreaker": icebreaker,
  "POST /api/gemini/compatibility": compatibility,
  "POST /api/gemini/date-planner": datePlanner,
  "POST /api/gemini/persona-chat": personaChat,
  "POST /api/gemini/profile-polish": profilePolish
};
function dispatch(method, pathname, body) {
  const handler = routes[`${method.toUpperCase()} ${pathname}`];
  if (!handler) {
    return fail(404, { error: "Not found" });
  }
  return handler(body);
}
export {
  compatibility,
  concierge,
  datePlanner,
  dispatch,
  generateWithFallback,
  health,
  icebreaker,
  isCapacityError,
  modelChain,
  personaChat,
  profilePolish
};
