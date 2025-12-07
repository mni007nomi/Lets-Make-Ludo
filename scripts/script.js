let tokens = []
let pathLoop = []

let finalPathPointsRed = []
let finalPathPointsGreen = []
let finalPathPointsYellow = []
let finalPathPointsBlue = []

const houses = ["red", "green", "yellow", "blue"]
//Order: red, green, yellow, blue
const startPositions = [0, 13, 26, 39]
const houseEntryPositions = [50, 63, 76, 89] 
const safeZones = [0, 8, 13, 21, 26, 34, 39, 47]

stopToken = false
houseFinishedCounter = [0, 0, 0, 0]
lastHouse = "red"

const rollSides = ["one", "two", "three", "four", "five", "six"]

let currentRolls = []

let lockStatus = {
    "red": true,
    "green": true,
    "yellow": true,
    "blue": true
}

const rollTransforms = [
    "rotateX(0deg) rotateY(0deg) rotateZ(0deg)",//one
    "rotateX(0deg) rotateY(90deg) rotateZ(0deg)",//two
    "rotateX(-90deg) rotateY(0deg) rotateZ(0deg)",//three
    "rotateX(90deg) rotateY(0deg) rotateZ(0deg)",//four
    "rotateX(0deg) rotateY(-90deg) rotateZ(0deg)",//five
    "rotateX(180deg) rotateY(0deg) rotateZ(0deg)"//six
]

function playSound(sound, volume = 1.0) {
    let audio = new Audio(sound)
    audio.volume = volume
    audio.play()
}

function restoreSides(dice){
    for(let i = 0; i < rollSides.length; i++)
        dice.querySelector('.'+rollSides[i]).style.backgroundColor = "rgba(255, 255, 255, 0.25)"
}

function setDice(dice, roll){
    dice.style.transform = rollTransforms[roll - 1]
    if(!dice.id.includes('02')) 
        dice.querySelector('.'+rollSides[roll - 1]).style.backgroundColor = "white"
}

function restartAnimation(element, newAnimation){
    element.style.animation = 'none'
    void element.offsetWidth
    element.style.animation = newAnimation
}

diceRolled = false
diceRollExpired = false
currentRoll = 0
playerHouse = 0
currentPlayer = 0
turnIsntFinished = false
bonus = false

const wait = ms => new Promise(res => setTimeout(res, ms))

function boardDistance(from, to) {
    let dist = (to - from + pathLoop.length) % pathLoop.length
    return dist
}

function getHittableEnemies(token, roll) {
    const targetIndex = (token.currentPathIndex + roll) % pathLoop.length

    return tokens.filter(t =>
        t.house !== token.house &&
        !t.insideFinalSteps &&
        !safeZones.includes(targetIndex) &&
        (t.currentPathIndex % pathLoop.length) === targetIndex
    )
}

function movePeacefully(moveableTokens){
    let mustHit = lockStatus[houses[currentPlayer]] // Needs 1 hit

    let bestToken = null
    let bestScore = -999

    for (let token of moveableTokens) {
        let score = 0
        let hittable = getHittableEnemies(token, currentRoll).length > 0

        if (hittable) {
            if (mustHit) score += 100   // Hit now to unlock
            else score -= 100           // Avoid hitting others
        } else {
            score += 20 // peaceful path reward
        }

        // Safety: prefer moving away from threats
        for (let enemy of tokens) {
            if (enemy.house !== token.house && !enemy.insideFinalSteps) {
                let dist = boardDistance(enemy.currentPathIndex, token.currentPathIndex)
                if (dist < 6) score -= (20 - dist * 3) // avoid enemies behind
            }
        }

        if (score > bestScore) {
            bestScore = score
            bestToken = token
        }
    }

    return bestToken
}

function moveTowardsHit(moveableTokens){
    let bestToken = null
    let bestScore = -999

    for (let token of moveableTokens) {
        let score = 0

        // Big reward for actual hit this move
        if (getHittableEnemies(token, currentRoll).length > 0) {
            score += 100
        }

        // Reward getting close to enemies
        let nearestEnemyDist = 50
        for (let enemy of tokens) {
            if (enemy.house !== token.house && !enemy.insideFinalSteps) {
                let dist = boardDistance(token.currentPathIndex, enemy.currentPathIndex)
                if (dist < nearestEnemyDist) nearestEnemyDist = dist
            }
        }
        score += (50 - nearestEnemyDist)

        if (score > bestScore) {
            bestScore = score
            bestToken = token
        }
    }

    return bestToken
}

function moveSmartly(moveableTokens){
    const goal = houseEntryPositions[currentPlayer] + 6

    let bestToken = null
    let bestScore = -999

    for (let token of moveableTokens) {
        let score = 0

        // Prioritize finishing
        let distToGoal = Math.abs(goal - (token.currentPathIndex + currentRoll))
        score += (50 - distToGoal)

        // Hitting bonus when safe
        if (getHittableEnemies(token, currentRoll).length > 0) {
            score += 30
        }

        // Reward being in safe zones
        if (safeZones.includes((token.currentPathIndex + currentRoll) % pathLoop.length)) {
            score += 10
        }

        if (score > bestScore) {
            bestScore = score
            bestToken = token
        }
    }

    return bestToken
}

function selectRandomBOTToken(){
    currentHouseTokens = tokens.filter(token => token.house == houses[currentPlayer])
    moveableTokens = currentHouseTokens.filter(token => token.canMove)
    if(moveableTokens.length == 0) return null
    if(moveableTokens.length == 1) return moveableTokens[0]
    /*
    Profiles
    Green - Pacifist
    Yellow - Aggressive
    Blue - Smart
    Each House needs to at least hit one token of the opposite house in order to unlock final home
    */
    selectedToken = null
    if(houses[currentPlayer] == "green"){
        selectedToken = movePeacefully(moveableTokens)
    }
    if(houses[currentPlayer] == "yellow"){
        selectedToken = moveTowardsHit(moveableTokens)
    }
    if(houses[currentPlayer] == "blue"){
        selectedToken = moveSmartly(moveableTokens)
    }

    return selectedToken
}

function makeNextTurn(){
    if(turnIsntFinished) return
    (async () => {
        await wait(500)

        if(lastHouse == "red") {
            turnIsntFinished = false
            return
        }

        turnIsntFinished = true
        await wait(250)

        while(turnIsntFinished){
            //roll Dice
            rollTwoDice(lastHouse)
            await wait(1200)
            determineCanMove()
            await wait(500)
            //Pre Move Bonus - Two Sixes Bonus
            if(bonus){
                await wait(300)
                bonus = false
                continue
            }

            while(true){
                //Implement Move Logic
                roll = currentRoll
                selectedToken = selectRandomBOTToken()
                await wait(500)

                if(selectedToken == null) break

                selectToken(tokens.indexOf(selectedToken))
                await wait(150 * (roll + 1) + 500)

                if(currentRolls.length == 0) break
            }
            //We are done with this turn
            //Post Move Bonus - Hit Bonus or Finish Bonus
            if(currentRolls.length == 0){
                await wait(300)
                if(bonus) {
                    await wait(500)
                    bonus = false
                    continue
                }
                turnIsntFinished = false
                skipDice()
                await wait(500)
                break
            }
            
        }
    })()
}

function determineCanMove(){
    if(currentPlayer != playerHouse) return

    playerTokens = tokens.filter(token => token.house == houses[currentPlayer])
    allStuck = false
    for(let i = 0; i < playerTokens.length; i++){
        if(playerTokens[i].finished) {
            playerTokens[i].canMove = false
            continue
        }
        if(playerTokens[i].atHome && currentRolls.includes(6)) {
            playerTokens[i].canMove = true
            continue
        }
        if(playerTokens[i].atHome && !currentRolls.includes(6)){ 
            playerTokens[i].canMove = false
            continue
        }
        currentIndex = playerTokens[i].currentPathIndex
        
        if(currentIndex + currentRoll > houseEntryPositions[currentPlayer] + 6){
            playerTokens[i].canMove = false
            continue
        }else{
            playerTokens[i].canMove = true
        }   
    }

    if(!playerTokens.some(token => token.canMove))
        allStuck = true

    if(allStuck)
        skipDice()
}

function skipDice(){
    if(currentRolls.length == 0) {
        //next Turn
        if(!turnIsntFinished){
            diceRolled = false
            diceRollExpired = true
            turnOffGlowTokens()
            highlightNextDiceRollButton()
            if(lastHouse != "red") {
                makeNextTurn() //For BOT Automation
            }
        }
        return
    }

    currentRolls.shift()
    popFromDiceSpace(currentPlayer)
    currentRoll = currentRolls[0]
    turnOffGlowTokens()
    determineCanMove()
    glowTokens(playerHouse)
    
    if(currentRolls.length == 0 && lastHouse == "red") skipDice()
}

function glowTokens(playerHouse) {
    if(playerHouse == 0){
        for(let i=0; i<4; i++)
            if(tokens[i].canMove)
                restartAnimation(tokens[i].htmlElement, 'glow 1s ease-in-out infinite')
    }

    if(playerHouse == 1){
        for(let i=0; i<4; i++)
            if(tokens[i+4].canMove)
                restartAnimation(tokens[i+4].htmlElement, 'glow 1s ease-in-out infinite')
    }

    if(playerHouse == 2){
        for(let i=0; i<4; i++)
            if(tokens[i+8].canMove)
                restartAnimation(tokens[i+8].htmlElement, 'glow 1s ease-in-out infinite')
    }

    if(playerHouse == 3){
        for(let i=0; i<4; i++)
            if(tokens[i+12].canMove)
                restartAnimation(tokens[i+12].htmlElement, 'glow 1s ease-in-out infinite')
    }
}

function turnOffGlowTokens() {
    for(let i=0; i<16; i++)
        restartAnimation(tokens[i].htmlElement, 'none')
}

function popUpCurrentPlayer(currentPlayer){
    playerTokens = tokens.filter(token => token.house == houses[currentPlayer])
    playerTokens.forEach(token => {
        token.htmlElement.style.zIndex = 60
    })
}

function restoreZIndex() {
  for(let i=0; i<16; i++)
    tokens[i].htmlElement.style.zIndex = 50
}

/* <i class="fa-solid fa-dice-one"></i>
<i class="fa-solid fa-dice-two"></i>
<i class="fa-solid fa-dice-three"></i>
<i class="fa-solid fa-dice-four"></i>
<i class="fa-solid fa-dice-five"></i>
<i class="fa-solid fa-dice-six"></i> */
function setDiceSpace(currentPlayer, roll, color = "white"){
    avatarId = `${houses[currentPlayer]}-avatar`
    avatar = document.getElementById(avatarId)

    iElement = document.createElement("i")
    iElement.classList.add(`fa-solid`, `fa-dice-${rollSides[roll -1]}`)
    iElement.style.color = color

    avatar.querySelector(".dice-space").appendChild(iElement)

    topIElement = avatar.querySelector(".dice-space").querySelector("i")
    topIElement.style.outline = '2px solid var(--yellow-color)'
}

function popFromDiceSpace(currentPlayer){
    avatarId = `${houses[currentPlayer]}-avatar`
    avatar = document.getElementById(avatarId)
    element = avatar.querySelector(".dice-space").querySelector("i")

    if(element != null)
        avatar.querySelector(".dice-space").querySelector("i").remove()

    topIElement = avatar.querySelector(".dice-space").querySelector("i")

    if(topIElement != null)
        topIElement.style.outline = '2px solid var(--yellow-color)'
}

function highlightNextDiceRollButton(){
    nextIndex = (currentPlayer + 1) % 4
    diceRollButton = document.getElementById(`dice-roll-button-${houses[nextIndex]}`)
    restartAnimation(diceRollButton, 'wobble 1s ease-in-out infinite')
    diceRollButton.style.boxShadow = '0 0 20px white'
    lastHouse = houses[nextIndex]
}

function unhighlightDiceRollButtons(){
    for(let i=0; i<4; i++){
        diceRollButton = document.getElementById(`dice-roll-button-${houses[i]}`)
        restartAnimation(diceRollButton, 'none')
        diceRollButton.style.boxShadow = 'none'
    }
}

function rollTwoDice(house){
    if(lastHouse !== house) return
    if(diceRolled) return
    diceRolled =  true

    currentPlayer = houses.indexOf(house)
    playerHouse = currentPlayer
    lastHouse = houses[currentPlayer]

    let dice = document.getElementById(`dice-${house}-01`)
    let diceRed = document.getElementById(`dice-${house}-02`)

    restoreSides(dice)
    restartAnimation(dice, 'roll 1s ease-in-out infinite alternate')
    restartAnimation(diceRed, 'roll 1s ease-in-out infinite alternate')
    playSound('./sounds/shake-and-roll.mp3', 0.05)
    setTimeout(() => {
        let roll = Math.floor(Math.random() * 6) + 1
        let rollRed = Math.floor(Math.random() * 6) + 1
        restartAnimation(dice, 'none')
        restartAnimation(diceRed, 'none')
        setDice(dice, roll)
        setDice(diceRed, rollRed)

        diceRollExpired = false

        if(roll != 6 && rollRed == 6) {
            setDiceSpace(currentPlayer, rollRed, "red")
            setDiceSpace(currentPlayer, roll)
            currentRolls.push(rollRed)
            currentRolls.push(roll)
        }else{
            setDiceSpace(currentPlayer, roll)
            setDiceSpace(currentPlayer, rollRed, "red")
            currentRolls.push(roll)
            currentRolls.push(rollRed)
        }
        if(roll == 6 && rollRed == 6) {
            addDiceRoll()
        }else{
            consumeDiceRoll()
        }
        currentRoll = currentRolls[0]
        determineCanMove()
        restoreZIndex()
        popUpCurrentPlayer(currentPlayer)
        glowTokens(playerHouse)
    }, 1000)
}

function selectToken(index){
    currentToken = tokens[index]
    if(currentToken.house !== lastHouse) return

    moveToken(currentToken, currentRoll)
}

function initialize(){
    tokenElements = document.getElementsByClassName('token') 

    padding = 75
    smallGap = 100
    bigGap = 450

    redOffsets = [
        {x: padding, y: padding}, 
        {x: padding + smallGap, y: padding}, 
        {x: padding, y: padding + smallGap}, 
        {x: padding + smallGap, y: padding + smallGap}
    ]
    
    greenOffsets = [
        {x: bigGap + padding, y: padding}, 
        {x: bigGap + smallGap + padding, y: padding}, 
        {x: bigGap + padding, y: padding + smallGap}, 
        {x: bigGap + smallGap + padding, y: padding + smallGap}
    ]

    yellowOffsets = [
        {x: bigGap + padding, y: bigGap + padding}, 
        {x: bigGap + smallGap + padding, y: bigGap + padding}, 
        {x: bigGap + padding, y: bigGap + smallGap + padding}, 
        {x: bigGap + smallGap + padding, y: bigGap + smallGap + padding}
    ]

    blueOffsets = [
        {x: padding, y: bigGap + padding}, 
        {x: padding + smallGap, y: bigGap + padding}, 
        {x: padding, y: bigGap + smallGap + padding}, 
        {x: padding + smallGap, y: bigGap + smallGap + padding}
    ]

    for(let i = 0; i < tokenElements.length; i++){
        x = -1
        y = -1
        if(i < 4){
            x = redOffsets[i].x
            y = redOffsets[i].y
        }
        if(i >= 4 && i < 8){
            x = greenOffsets[i - 4].x
            y = greenOffsets[i - 4].y
        }
        if(i >= 8 && i < 12){
            x = yellowOffsets[i - 8].x
            y = yellowOffsets[i - 8].y
        }
        if(i >= 12 && i < 16){
            x = blueOffsets[i - 12].x
            y = blueOffsets[i - 12].y
        }
        token = {
            house: null,
            position: {x: x, y: y},
            startPosition: {x: x, y: y},
            htmlElement: tokenElements[i],
            locked: true,
            currentPathIndex: -1,
            atHome: true,
            finished: false,
            canMove: false,
            insideFinalSteps: false
        }
        if(tokenElements[i].classList.contains('red'))
            token.house = 'red'
        else if(tokenElements[i].classList.contains('green'))
            token.house = 'green'
        else if(tokenElements[i].classList.contains('blue'))
            token.house = 'blue'
        else if(tokenElements[i].classList.contains('yellow'))
            token.house = 'yellow'

        tokens.push(token)
    }
}

function sendHome(index){
    tokens[index].currentPathIndex = -1
    tokens[index].atHome = true
    tokens[index].htmlElement.style.left = tokens[index].startPosition.x + "px"
    tokens[index].htmlElement.style.top  = tokens[index].startPosition.y + "px"
    return false
}

/**
 * Helper to add N points in a straight line.
 * dx = change in X per step
 * dy = change in Y per step
 */
function addLine(startX, startY, dx, dy, count) {
    for (let i = 0; i < count; i++) {
        pathLoop.push({
            x: startX + dx * i,
            y: startY + dy * i,
        })
    }
}

function createPathLoop() {
    const xOffset = 50
    const yOffset = 300
    const cell = 50  // cell size

    // --- SECTION 1: Move 6 cells → Right ---
    addLine(0, yOffset, xOffset, 0, 6)

    // --- SECTION 2: Move 6 cells ↑ Up ---
    addLine(xOffset * 6, yOffset - cell, 0, -cell, 6)

    // Middle turning point
    pathLoop.push({ x: xOffset * 7, y: yOffset - cell * 6 })

    // --- SECTION 3: Move 6 cells ↓ Down ---
    addLine(xOffset * 8, yOffset - cell * 6, 0, cell, 6)

    // --- SECTION 4: Move 6 cells → Right ---
    addLine(xOffset * 9, yOffset, cell, 0, 6)

    // Middle turning point
    pathLoop.push({ x: xOffset * 14, y: yOffset + cell })

    // --- SECTION 5: Move 6 cells ← Left ---
    addLine(xOffset * 14, yOffset + cell * 2, -cell, 0, 6)

    // --- SECTION 6: Move 6 cells ↓ Down ---
    addLine(xOffset * 8, yOffset + cell * 3, 0, cell, 6)

    // Middle turning point
    pathLoop.push({ x: xOffset * 7, y: yOffset + cell * 8 })

    // --- SECTION 7: Move 6 cells ↑ Up ---
    addLine(xOffset * 6, yOffset + cell * 8, 0, -cell, 6)

    // --- SECTION 8: Move 6 cells ← Left ---
    addLine(xOffset * 5, yOffset + cell * 2, -cell, 0, 6)

    // Final turning point
    pathLoop.push({ x: 0, y: yOffset + cell })

    // Rotate first element to end
    pathLoop.push(pathLoop.shift())
}

// Helper: Adds 6 points in a straight direction
function addFinalLine(array, startX, startY, dx, dy) {
    for (let i = 0; i < 6; i++) {
        array.push({
            x: startX + dx * i,
            y: startY + dy * i,
        })
    }
}

function addFinalPathPoints() {
    const cell = 50   
    // Configurations for each house
    const paths = {
        red:    { array: finalPathPointsRed,    x: 50,  y: 350, dx:  1, dy:  0 },
        green:  { array: finalPathPointsGreen,  x: 350, y:  50, dx:  0, dy:  1 },
        yellow: { array: finalPathPointsYellow, x: 650, y: 350, dx: -1, dy:  0 },
        blue:   { array: finalPathPointsBlue,   x: 350, y: 650, dx:  0, dy: -1 },
    }
    // Build each path
    for (const key in paths) {
        const p = paths[key]
        addFinalLine(p.array, p.x, p.y, p.dx * cell, p.dy * cell)
    }
}

function moveToken(token, roll) {
  if (stopToken) return
  if (token.finished) return
  if (diceRollExpired) return
  if (token.atHome && roll < 6) return
  // choose start index for houses (red default 0)
  let startIndex = 0
  if (token.house === "green") startIndex = startPositions[1]
  else if (token.house === "yellow") startIndex = startPositions[2]
  else if (token.house === "blue") startIndex = startPositions[3]

  // If at home and roll == 6, place on board and consume dice
  if (token.currentPathIndex === -1) {
    if (roll !== 6) return
    playSound('./sounds/level-up.mp3', 0.05)
    const point = pathLoop[startIndex]
    token.currentPathIndex = startIndex
    token.atHome = false
    token.htmlElement.style.left = point.x + "px"
    token.htmlElement.style.top  = point.y + "px"
    token.position.x = point.x
    token.position.y = point.y

    turnOffGlowTokens()
    skipDice()
    return
  }

  const pathLen = pathLoop.length
  const entry = houseEntryPositions[
    token.house === "red" ? 0 :
    token.house === "green" ? 1 :
    token.house === "yellow" ? 2 : 3
  ]
  const finalArray =
    token.house === "red" ? finalPathPointsRed :
    token.house === "green" ? finalPathPointsGreen :
    token.house === "yellow" ? finalPathPointsYellow :
                              finalPathPointsBlue

  // pre-check overshoot:
  const curIdx = token.currentPathIndex
  const stepsToEntry = (entry - curIdx + pathLen) % pathLen
  const insideFinal = curIdx > entry
  const distanceInsideFinal = insideFinal ? (curIdx - entry) : 0

  if (insideFinal) {
    const remainingToFinish = 6 - distanceInsideFinal
    if (roll > remainingToFinish) {
      diceRollExpired = false
      playSound('./sounds/wrong-sound.mp3', 0.03)
      return
    }
  } else {
    if (roll > stepsToEntry + 6) {
      diceRollExpired = false
      playSound('./sounds/wrong-sound.mp3', 0.03)
      return
    }
  }

  // Move is valid — consume dice and animate steps
  let curIndex = token.currentPathIndex

  for (let s = 1; s <= roll; s++) {
    setTimeout(() => {

      curIndex++

      // ---------- CASE: landing on entry tile ----------
      if (curIndex === entry) {

        // If token is locked, skip entering and continue looping
        if (token.locked) {
          curIndex = curIndex % pathLen
        }

        const point = pathLoop[curIndex % pathLen]
        token.htmlElement.style.left = point.x + "px"
        token.htmlElement.style.top  = point.y + "px"
        token.position.x = point.x
        token.position.y = point.y
        playSound('./sounds/hop.mp3', 0.02)
        return
      }

      // ---------- CASE: inside final zone ----------
      if (curIndex > entry) {

        // Prevent entering final path if locked
        if (token.locked) {
          curIndex = curIndex % pathLen
          const point = pathLoop[curIndex]
          token.htmlElement.style.left = point.x + "px"
          token.htmlElement.style.top  = point.y + "px"
          token.position.x = point.x
          token.position.y = point.y
          playSound('./sounds/hop.mp3', 0.02)
          return
        }

        const distance = curIndex - entry // 1..6
        const finalIdx = distance - 1     // 0..5

        if (finalIdx >= 0 && finalIdx < finalArray.length) {
          token.insideFinalSteps = true
          const point = finalArray[finalIdx]
          token.htmlElement.style.left = point.x + "px"
          token.htmlElement.style.top  = point.y + "px"
          token.position.x = point.x
          token.position.y = point.y
          playSound('./sounds/hop.mp3', 0.02)
        }
        return
      }

      // ---------- CASE: normal circular path ----------
      const point = pathLoop[curIndex % pathLen]
      token.htmlElement.style.left = point.x + "px"
      token.htmlElement.style.top  = point.y + "px"
      token.position.x = point.x
      token.position.y = point.y
      playSound('./sounds/hop.mp3', 0.02)
    }, 120 * s)
  }

  setTimeout(() => {
    token.currentPathIndex = curIndex
    checkForHit(token)
    skipDice()
    checkFinished(token)
  }, 120 * roll + 20)
}

function endGame(currentPlayer) {
  playSound('./sounds/win.mp3', 0.02)

  player = ''
  if(currentPlayer == 0) player = 'Player'
  else
    player = `CPU ${houses[currentPlayer]}`

  document.getElementById('win-text').innerHTML = `${player} wins!`
  document.getElementById('win').style.display = 'flex'
}

function reset(){
    window.location.reload()
}

function checkForHit(token){
  const house = token.house
  hit = false
  for(let i=0; i<16; i++){
    pathIndexToken01 = tokens[i].currentPathIndex % pathLoop.length
    pathIndexToken02 = token.currentPathIndex % pathLoop.length
    if(tokens[i].house !== house && pathIndexToken01 === pathIndexToken02 && 
        !safeZones.includes(pathIndexToken01) && !tokens[i].insideFinalSteps && !token.insideFinalSteps){
      playSound('./sounds/hit_new.mp3', 0.05)
      hit = true
      setTimeout(() => {
          sendHome(i)
          addDiceRoll()
      }, 200)
      break
    }
  }
  if(hit){
    if(lockStatus[house]){
        houseTokens = tokens.filter(token => token.house === house)
        for(let i=0; i<houseTokens.length; i++){
            houseTokens[i].locked = false
        }
        setTimeout(() => {
            playSound('./sounds/unlocked.mp3', 0.05)
            document.getElementById(`${house}-lock`).querySelector("i").classList.remove("fa-lock")
            document.getElementById(`${house}-lock`).querySelector("i").classList.add("fa-lock-open")
            lockStatus[house] = false
        }, 200)
    }
  }
}

function checkFinished(token){
    if(token.currentPathIndex === houseEntryPositions[currentPlayer] + 6){
        token.finished = true
        playSound('./sounds/token-finished.mp3', 0.05)
        addDiceRoll()
        houseFinishedCounter[currentPlayer]++
        if(houseFinishedCounter[currentPlayer] == 4) {
            endGame(currentPlayer)
        }
    }
}

function addDiceRoll(){
    unhighlightDiceRollButtons()
    bonus = true
    diceRolled = false
    diceRollButton = document.getElementById(`dice-roll-button-${houses[currentPlayer]}`)
    restartAnimation(diceRollButton, 'wobble 1s ease-in-out infinite')
    diceRollButton.style.boxShadow = '0 0 20px white'
    lastHouse = houses[currentPlayer]
    stopToken = true
}

function consumeDiceRoll(){
    bonus = false
    diceRolled = true
    diceRollButton = document.getElementById(`dice-roll-button-${houses[currentPlayer]}`)
    restartAnimation(diceRollButton, 'none')
    diceRollButton.style.boxShadow = 'none'
    stopToken = false
}

initialize()
createPathLoop()
addFinalPathPoints()