# Sasa-trade

The site and its Gemini function can be deployed together on Netlify. The Gemini key is stored in Netlify and is never added to the public website.

## පහසුම setup එක: Netlify

1. Google AI Studio එකෙන් chat එකේ කලින් share කළ key එක **revoke** කරලා අලුත් key එකක් හදාගන්න. අලුත් key එක GitHub හෝ website code එකට දාන්න එපා.
2. Netlify.com වෙත Google/GitHub account එකෙන් sign in වී **Add new site → Import an existing project → GitHub** තෝරන්න. `Sasa-trade` repository එක තෝරලා deploy කරන්න. `netlify.toml` නිසා වෙනත් build setting එකක් සාමාන්‍යයෙන් අවශ්‍ය නැහැ.
3. Netlify හි site එක විවෘත කර **Site configuration → Environment variables** යන්න. `GEMINI_API_KEY` නමින් variable එකක් හදා, අලුත් key එක value එකට දමා save කරන්න. මේ key එක chat එකට හෝ GitHub වෙත දාන්න එපා.
4. **Deploys → Trigger deploy → Deploy site** තෝරා නැවත deploy කරන්න.
5. Netlify දෙන `https://...netlify.app` link එක විවෘත කර ප්‍රශ්නයක් යවා පරීක්ෂා කරන්න.

Gemini 2.5 Flash with Google Search grounding භාවිතා කර පිළිතුර සහ තිබේ නම් මූලාශ්‍ර පෙන්වයි. Site එක පොදු බැවින් Google AI Studio/Google Cloud තුළ API usage limits සකසන්න.

Run the function checks with `node --test`.
