# 🎲 Let's Make Ludo — HTML, CSS & JavaScript  
A fully interactive, browser-based **Ludo game** built with JavaScript — featuring animations, smooth gameplay, and advanced BOT automation with custom personalities.

This project is created step-by-step as part of the “Let's Make Ludo” YouTube series, where each episode adds new gameplay mechanics, UI enhancements, or internal systems.

---

## 🎥 Demo  
![Ludo Demo](./images/screen-shot.png)

---

## 📌 Features

### ✅ Core Gameplay  
- Complete turn-based Ludo system
- Dice rolling animations
- Token movement with smooth transitions
- Safe zones, home entry logic, finishing logic
- Bonus turns (Sixes, Hits, Finish)


### 🤖 BOT Automation (Advanced AI)  
- BOTs can fully play the game following real rules
- Intelligent decision-making (when to hit, avoid danger, finish early, etc.)
- 3 Personalities:
    - Green – The Pacifist (avoids fighting)
    - Yellow – The Aggressive (actively hunts enemies)
    - Blue – The Smart (balanced, strategic, goal-oriented)
- Dynamic scoring & evaluation system
- No race conditions — fully sequential and stable
- Automatic turn progression 

### 🎮 Player Experience  
- Highlighting tokens that can move
- Dice roll guidance
- Smooth game flow
- Player vs BOT or BOT vs BOT support  

---

## 📂 Project Structure

```
/images         → images  
/sounds         → sfx  
/scripts        → core JS logic  
   script.js    
/styles         → UI styling 
   style.css 
index.html      → main game canvas  
readme.md       → project description
```

---
### 🧠 Recent Improvements (Part 7)  
- Implemented ``makeNextTurn()`` for clean automated turn cycles
- Added BOT personality logic with weighted decision scoring
- Fixed race conditions & event-driven timing issues
- Improved dice handling + skip logic
- More natural & fun BOT gameplay 

---
### 🛠️ Technologies Used  
- HTML5
- CSS3
- Vanilla JavaScript
- Modular JS game engine architecture

---
## ▶️ How to Run

1. Clone the repository:
```bash
git clone https://github.com/mni007nomi/Lets-Make-Ludo
```

2. Open the project
3. Simply open `index.html` in a browser — no build steps required.

---

## 🤝 Contributing

Pull requests are welcome!  
If you'd like to improve animations, add themes, or optimize performance — feel free to open an issue.

---

## ⭐ Support

If you enjoy this project, please consider:

- ⭐ starring the repo  
- 📺 following the YouTube series
[YouTube Playlist](https://www.youtube.com/playlist?list=PLh8tSCp2f8emYAIVBmzcpzc4lHvyvSaMd)
- 💬 sharing feedback or ideas  

---