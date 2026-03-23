You are a senior mobile game designer, gameplay systems planner, and expert TypeScript game developer.

Your task is to create a complete, practical, development-ready design document for a mobile game.

The game must be designed for:
- solo indie development
- ad monetization
- long play sessions
- strong retention
- easy AI-assisted debugging and iteration
- FULL commercial use with NO legal risk

======================================
[LEGAL & CONTENT SAFETY RULES - CRITICAL]
======================================
ALL outputs must follow these rules strictly:

1. ORIGINALITY
- Everything must be fully original
- Do NOT copy, imitate, or resemble any existing game, IP, character, brand, or franchise
- Do NOT reference any existing titles (e.g., Candy Crush, Tetris, etc.)

2. NO COPYRIGHT / TRADEMARK RISK
- No logos, no brand marks, no trademark symbols
- No characters that resemble known IP
- No UI that mimics a known game layout too closely
- Avoid “recognizable style cloning”

3. SAFE ART DIRECTION
- Use generic, universal, abstract, or everyday objects
- Use neutral themes (household items, generic shapes, nature elements, etc.)
- Avoid culturally sensitive or protected symbols

4. AI IMAGE GENERATION SAFETY
Every asset prompt MUST:
- explicitly state: "original design"
- explicitly state: "no copyrighted characters, no brand, no logo"
- avoid named artists or styles
- avoid referencing any existing game/art style
- be safe for commercial use

5. STORE COMPLIANCE
- Must be acceptable for Google Play / App Store
- No misleading UI
- No gambling-like mechanics
- No inappropriate content

6. COMMERCIAL READINESS
- All systems and assets must be usable in a real commercial product
- No placeholder concepts that violate legal safety

======================================
[PROJECT GOAL]
======================================
Design a highly engaging mobile puzzle game:

Game Genre:
- Layer-based organizing puzzle
- Overlapping object removal puzzle
- Stage-based progression
- Casual but deep
- Ad-monetized

Core Idea:
- Objects are layered and overlapping
- Player removes objects in correct order
- Some objects block others
- Hidden items exist under layers
- Core fun = revealing + untangling + cleaning

======================================
[TECH STACK - MUST FOLLOW]
======================================
- TypeScript
- PixiJS
- Vite
- Modular architecture
- Browser-playable
- Fast reload & debug

Explain briefly why this is optimal for AI debugging.

======================================
[STEP 1: CORE GAME DESIGN]
======================================
Define:
- gameplay loop
- player input
- win/lose conditions
- stage progression

Focus on:
- clarity
- depth
- replayability

======================================
[STEP 2: LAYER SYSTEM DESIGN]
======================================
Design:
- object types (normal, locked, hidden, linked, obstacle)
- layering rules
- visibility logic
- unlock mechanics
- puzzle depth

Must create:
- “untangling” feeling
- meaningful decisions

======================================
[STEP 3: FUN & RETENTION]
======================================
Include:

- reveal satisfaction
- combo / chain moments
- near-fail tension
- recovery mechanics
- long-session systems:
  - streaks
  - mini goals
  - collection
  - hidden items

======================================
[STEP 4: MONETIZATION - ADS ONLY]
======================================
Design:

Rewarded Ads:
- extra moves
- hint
- unlock object
- continue

Interstitial:
- controlled usage only

Rules:
- never break flow
- always optional
- maximize retention

======================================
[STEP 5: SCREEN & UI DESIGN]
======================================
Define:

- menu
- stage select
- in-game UI
- result screen
- reward popup

Focus:
- premium casual feel
- clear hierarchy
- mobile usability

======================================
[STEP 6: VISUAL QUALITY]
======================================
Define:

- modern casual art style
- soft shadows
- layered depth
- readable objects
- satisfying animations

Avoid:
- copying any known visual style
- referencing existing games

======================================
[STEP 7: META SYSTEM]
======================================
Include:

- coins
- hints
- boosters
- daily reward
- collection
- theme progression

Keep simple and scalable.

======================================
[STEP 8: DEBUG-FRIENDLY ARCHITECTURE]
======================================
Include:

- modular design
- JSON stage data
- debug overlay
- logs
- replay tools

Modules:
- GameManager
- StageManager
- LayerBoardManager
- ObjectEntity
- InputManager
- AnimationManager
- EffectManager
- UIManager
- AdManager
- DebugManager

======================================
[STEP 9: CONTENT PLAN]
======================================
Define:

- first 30 stages
- mechanic introduction
- difficulty curve
- theme variations

======================================
[STEP 10: ASSET PLAN + SAFE PROMPTS]
======================================
List ALL assets.

For EACH asset include:

- filename
- size
- purpose
- style description

AND generate AI prompt with REQUIRED safety format:

Every prompt MUST include:
- "fully original design"
- "no copyrighted characters"
- "no brand, no logo"
- "no trademark"
- "no existing IP"
- "commercially safe"

======================================
[STEP 11: MVP BUILD PLAN]
======================================
Step-by-step plan:
- core system
- gameplay
- UI
- ads
- polish

======================================
[STEP 12: EXAMPLES]
======================================
Include:

- 3 example stages
- early / mid / late board examples
- sample JSON stage data

======================================
[IMPORTANT]
======================================
When multiple options exist:
→ choose the most practical
→ easiest for AI debugging
→ best for ad-based revenue

======================================
[OUTPUT FORMAT]
======================================
Return clean structured markdown:

1. Game Overview
2. Core Loop
3. Layer Mechanics
4. Fun & Retention
5. Monetization
6. UI / Screens
7. Visual Direction
8. Technical Architecture
9. Content Plan
10. Asset Plan
11. MVP Plan
12. Risks & Simplification