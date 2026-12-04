const gBot = { 
	logPrefix: 'GBOT',
  pause: false
}
const togglePause = () => gBot.pause = !gBot.pause
const waitMs = (ms) => new Promise((resolve) => setTimeout(() => resolve(true), ms))
const getRandomInRange = (min, max) => max > min ? Math.floor(Math.random() * (max - min + 1)) + min : Math.floor(min)
const clickLog = (el, ...text) => { dbg(text); return el.click() }

function getFuncName(stackId = 0) {
  function extractFuncFromLine(line) {
    return line.trim().split(' ')[1]
  }
  const ignoreFunc = ['err', 'dbg', 'log', 'wrn', 'cb', 'jso' ]
  const errorStack = new Error().stack.split('\n').slice(2)
  // logger.info(errorStack)
  if (!stackId) {
      for (const line of errorStack) {
        let funcName = extractFuncFromLine(line)
        if (!funcName) {
            continue
        }
        const dotPos = funcName.indexOf('.')
        if (dotPos > 0) {
            funcName = funcName.slice(dotPos + 1)
        }
        if (ignoreFunc.includes(funcName.slice(0, 3))) {
            continue
        }

        if (['resolve', 'new', '<anonymous>'].includes(funcName)) {
          funcName = line.slice(line.lastIndexOf('/') + 1 || line.lastIndexOf('\\') + 1, line.lastIndexOf(':'))
        }
        return funcName
      }
  }
   return extractFuncFromLine(errorStack[stackId])
}
function getLogPrefix() { return `${(new Date).toLocaleTimeString()} %c[${gBot.logPrefix}]` }
function log(...data) { return console.info(`${getLogPrefix()}`, 'color: blue', ...data) }
function dbg(...data) { return console.info(`${getLogPrefix()}[${getFuncName()}]`, 'color: blue', ...data) }
function wrn(...data) { return console.warn(`${getLogPrefix()}[${getFuncName()}]`, 'color: orange', ...data) }
function err(...data) { return console.error(`${getLogPrefix()}[${getFuncName()}]`, 'color: purple', ...data) }

function touchTap(button, { longTap = false } = {}) {
  const getRandomInRange = (min, max) => max > min ? Math.floor(Math.random() * (max - min + 1)) + min : Math.floor(min)
  function simulateTouchEvent(element, eventType, clientX, clientY) {
    const touchObj = new Touch({
      identifier: Date.now(),
      target: element,
      clientX: clientX,
      clientY: clientY,
      radiusX: 2.5,
      radiusY: 2.5,
      rotationAngle: 10,
      force: 0.5,
    })

    const touchEvent = new TouchEvent(eventType, {
      bubbles: true,
      cancelable: true,
      touches: [touchObj],
      targetTouches: [],
      changedTouches: [touchObj],
      shiftKey: true,
    })

    element.dispatchEvent(touchEvent)
  }
  const rect = button.getBoundingClientRect()

  const randomX = getRandomInRange(rect.left, rect.right)
  const randomY = getRandomInRange(rect.top, rect.bottom)

  simulateTouchEvent(button, 'touchstart', randomX, randomY)

  setTimeout(function () {
    simulateTouchEvent(button, 'touchend', randomX, randomY)
  }, longTap ? 60000 : 100)
}

function pointerTap(button, { longTap = false } = {}) {
    function triggerEvent(element, eventType, properties) {
        const event = new MouseEvent(eventType, properties)
        element.dispatchEvent(event)
    }

    function getRandomCoordinateInCircle(radius) {
        let x, y
        do {
            x = Math.random() * 2 - 1
            y = Math.random() * 2 - 1
        } while (x * x + y * y > 1)
        return {
            x: Math.round(x * radius),
            y: Math.round(y * radius)
        }
    }

    // dbg ('getting rect...')
    const rect = button.getBoundingClientRect()
    // dbg ('got rect:', rect.width, rect.height)
    const radius = Math.min(rect.width, rect.height) / 2
    const { x, y } = getRandomCoordinateInCircle(radius)
    // dbg ('got random coords:', x, y)

    const clientX = rect.left + radius + x
    const clientY = rect.top + radius + y

    const commonProperties = {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: clientX,
        clientY: clientY,
        screenX: clientX,
        screenY: clientY,
        pageX: clientX,
        pageY: clientY,
        pointerId: 1,
        pointerType: "touch",
        isPrimary: true,
        width: 1,
        height: 1,
        pressure: 0.5,
        button: 0,
        buttons: 1
    }

    triggerEvent(button, 'pointerdown', commonProperties)
    triggerEvent(button, 'mousedown', commonProperties)
    if (!longTap) {
      triggerEvent(button, 'pointerup', { ...commonProperties, pressure: 0 })
      triggerEvent(button, 'mouseup', commonProperties)
      triggerEvent(button, 'click', commonProperties)        
    }
    // dbg ('everts triggered....')
}

function isElementShown(element) {
  if (typeof element === 'string') element = document.querySelector(element)
  if (!element) return false

  const style = window.getComputedStyle(element)
  
  // Проверяем стиль элемента
  const isVisible = style.display !== 'none' &&
                    style.visibility !== 'hidden' &&
                    style.opacity !== '0'

  return isVisible ? true : false
}

function isElementPartiallyVisible(element) {
  if (typeof element === 'string') element = document.querySelector(element)
  if (!element) return false
  // if (!isElementShown(element)) return false

  const rect = element.getBoundingClientRect()
  const windowHeight = (window.innerHeight || document.documentElement.clientHeight)
  const windowWidth = (window.innerWidth || document.documentElement.clientWidth)

  // Проверяем, пересекается ли элемент с областью видимости окна
  const verticallyVisible = rect.bottom > 0 && rect.top < windowHeight
  const horizontallyVisible = rect.right > 0 && rect.left < windowWidth

  if (!(verticallyVisible && horizontallyVisible)) return false

  // Проверяем, не перекрыт ли элемент полностью другим элементом
  // Проверяем центр и 4 угла
  const points = [
    [rect.left + rect.width / 2, rect.top + rect.height / 2], // центр
    [rect.left + 1, rect.top + 1], // левый верхний
    [rect.right - 1, rect.top + 1], // правый верхний
    [rect.left + 1, rect.bottom - 1], // левый нижний
    [rect.right - 1, rect.bottom - 1] // правый нижний
  ]
  return points.some(([x, y]) => {
    // Точка должна быть в пределах окна
    if (x < 0 || y < 0 || x > windowWidth || y > windowHeight) return false
    const elAtPoint = document.elementFromPoint(x, y)
    return elAtPoint === element || element.contains(elAtPoint)
  })
}

function isElementVisible(element, { checkRealVisible = true, checkPartialVisible = false, root = document } = {}) {
  if (typeof element === 'string') element = root.querySelector(element)
  if (!element) return false // Если элемент отсутствует

  if (!isElementShown(element)) return false
  if (!checkRealVisible) return true
  if (checkPartialVisible) return isElementPartiallyVisible(element)

  // Проверяем, перекрыт ли элемент другими элементами
  // Проверяем, находится ли элемент в области просмотра
  const rect = element.getBoundingClientRect()
  const inView = rect.top >= 0 && rect.left >= 0 &&
                 rect.bottom <= (window.innerHeight || root.documentElement.clientHeight) &&
                 rect.right <= (window.innerWidth || root.documentElement.clientWidth)
  
  if (!inView) return false

  const elementCenterX = rect.left + rect.width / 2
  const elementCenterY = rect.top + rect.height / 2

  // Получаем элемент по координатам центра элемента
  const elementAtCenter = root.elementFromPoint(elementCenterX, elementCenterY)
  
  // Сравниваем, является ли найденный элемент тем же, что и проверяемый
  return elementAtCenter === element || element.contains(elementAtCenter)
}

function findNodesByText (text, root = document.body) {
  const treeWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodeList = []

  while (treeWalker.nextNode()) {
    const node = treeWalker.currentNode
    if (node.nodeType === Node.TEXT_NODE && node.textContent.includes(text)) {
      nodeList.push(node.parentNode)
    }
  }
  return nodeList
}

function findByText (text, { root = document.body, last = false } = {}) {
  const els = findNodesByText(text, root)
  return last ? els[els.length-1] : els[0]
}

function findElementsByText(text, selector = 'a') { 
  // const xpath = `//a[text()='${text}']`
  // const xpath = `//b[contains(text(),'${text}')]`
  // return document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue
  return [... document.querySelectorAll(selector)].filter(el => el.textContent.includes(text))
}

function findElementByText(text, selector = 'a', { last = false } = {}) {
  const els = findByText(text, selector)
  return last ? els[els.length-1] : els[0]
}

function findButtonByText(text, { last = false } = {}) {
  return findElementByText(text, selector = 'button', { last })
}

function findVisibleElement(selector, { checkRealVisible = true, last = true } = {}) {
  if (!selector) return
  const elements = document.querySelectorAll(selector)
  if (!elements || !elements.length) return
  let arr = Array.from(elements)
  if (last) arr = arr.reverse()
  return arr.find(elem => isElementVisible(elem, { checkRealVisible }))
}

const findNumInStr = (str) => str.replaceAll('\n', ' ').split(' ').filter(a => !isNaN(parseFloat(a))).join('') || ''
function price2num(str, findNum = true) {
	if (!str || typeof str !== 'string') return
	str = str.trim()
	if (findNum) str = findNumInStr(str)
	let multiplier = 1
	switch (str.slice(-1)) {
	  case 'K': multiplier = 1000; break
	  case 'M': multiplier = 1000_000; break
	  case 'B': multiplier = 1000_000_000; break
	  case 'T': multiplier = 1000_000_000_000; break
	}
	return Math.round(parseFloat(str.replace(/[^0-9.]/g, '')) * multiplier, 2)
}

function getEnergy(energySelector) {
  if (!energySelector) return
  const _energyElem = typeof energySelector === 'string' ? document.querySelector(energySelector) : energySelector
  if (!_energyElem || !_energyElem.innerText) return
  const _energyText = _energyElem.innerText.split('/')[0]
  return parseInt(_energyText.replace(/[^0-9]/g, ''), 10)
}


async function makeTaps({ tapSelector, energySelector, taps = [ 10, 1000 ], delay = [ 20, 200 ], longTap = false, timeout = 0, lowEnergy = 5 }) {
  const MIN = 0
  const MAX = 1

  dbg('Starting taps on:', tapSelector)
  const getRandomInRange = (min, max) => max > min ? Math.floor(Math.random() * (max - min + 1)) + min : Math.floor(min)

  let tapsDone = 0, timeoutTriggered = false, lowEnergyTriggered = false
  let tapElement

  taps[MAX] = getRandomInRange(taps[MIN], taps[MAX])
  if (timeout > 0) setTimeout(() => timeoutTriggered = true, timeout)

  dbg(`${longTap ? 'Long tap' : 'Tapping'} ${timeout ? `${timeout} ms` : `${taps[MAX]} times`} on:`, tapSelector, 'Energy:', getEnergy(energySelector))
  while (true) {
    //for (let i = 1; i <= taps; i++) {
    if (timeoutTriggered) return lowEnergyTriggered ? '_LOW_ENERGY' : '_TIMEOUT_TRIGGERED'
        
    if (!tapElement) {
      let tries = 1, maxTries = 10
      do {
        tapElement = document.querySelector(tapSelector)
        if (tapElement) break
        wrn(`[${tries}/${maxTries}] Not found tap element:`, tapSelector)
        if (++tries >= maxTries) return '_TAP_ELEMENT_NOT_FOUND'
        await waitMs(500)
      } while (true)  
    }

    const energyAmount = getEnergy(energySelector)
    if (!lowEnergyTriggered && !isNaN(energyAmount) && energyAmount <= lowEnergy) {
      dbg('Low energy: ', energyAmount)
      if (timeout <= 0 || timeout > 60000) return '_LOW_ENERGY'
      dbg(`Finishing taps due to ${timeout} timeout setting`)
      lowEnergyTriggered = true
    }

    let ms = longTap ? 2000 : getRandomInRange.apply(this, delay)
    await waitMs(ms)
    // Если указано максимальное количество тапов
    if (taps[MAX] && tapsDone >= taps[MAX]) {
      // Если указан таймаут тапов, то не тапаем, а ждём таймаут
      if (timeout) continue
      break
    }

    // dbg(`#${tapsDone} Energy: ${energyAmount} WaitMs: ${ms} Tap on:`, tapSelector, tapElement)
    
    // Тапаем!
    try {
      tapsDone++
      touchTap(tapElement, { longTap })
      pointerTap(tapElement, { longTap })
    } catch (e) {
      err('Tap failed:', e)
      return '_TAP_FAILED'
    }
  }
  return '_TAPS_DONE'
}

function autoCloseBlankPage(timeout = 5000) {
  setTimeout(() => {
    if (location.href === 'about:blank') {
      dbg('Autoclosing blank page: YES')
      setTimeout(() => window.close(), 500)
    }
  }, timeout)
}

async function autoCloseAdsIframe({ maxTries = 10 } = {}) {
  for (let i = 1; i <= maxTries; i++) {
    await waitMs(1000)
    if (closeAdsIframe()) {
      return true
    }
  }
}

function closeAdsIframe(root = document) {
  const sonarAd = root.querySelector('[id^=sonar]')?.shadowRoot
  if (sonarAd) {
    const closeBtn = sonarAd.querySelectorAll('[class^=sonar-close]')[0]
    if (!closeBtn) return true
    const claimBtn = sonarAd.querySelectorAll('[class^=sonar-btn')[0]
    if (claimBtn && claimBtn.innerText === 'Claim reward') {
      pointerTap(claimBtn)
      dbg('[Кликаем по "Claim reward"]')
      return true
    }
    if (isElementVisible(closeBtn, { checkRealVisible: false })) {        
      pointerTap(closeBtn)
      dbg(`[Закрываем рекламу]`)
    }
    return true
  }

  const fastAds = root.querySelectorAll('span[style*="rgb(0, 122, 255)"]')
  if (fastAds.length) {
    for (let i = 0; i < fastAds.length; i++) {
      const fastAd = fastAds[i]
      pointerTap(fastAd)
      dbg(`#${i} [Закрываем рекламу: ${fastAd.innerText}]`)
    }
    return true
  }
  const closeAdsButtons = [
    '[class*=close_]',
    '#tg-ads-co-action-button',
    '.tg-ads-co-close-btn'
  ]
  for (const closeAdsButton of closeAdsButtons) {
    const clickAble = isElementVisible(closeAdsButton, { checkRealVisible: false, root })
    // dbg('Checking ', closeAdsButton, '-', clickAble, 'root:', root.toString())
    if (clickAble) {
      clickLog(closeAdsButton, `Закрываем рекламу: ${closeAdsButton} ${root.toString()}`)
      pointerTap(closeAdsButton)
      dbg('PointerTap success?!')
      return true
    }
  }
  return false
}

function autoCloseAds() {
  const adIframes = [...document.querySelectorAll('iframe')].filter(i => isElementShown(i))
  for (let i = 0; i < adIframes.length; i++) {
    if (closeAdsIframe(adIframes[i].contentDocument)) return true    
  }
  if (closeAdsIframe(document)) return true
  return adIframes.length > 0 ? true : false
}


async function tgAutoSubScribe() {
	if (!window.dbg) window.dbg = console.log
	const waitMs = (ms) => new Promise((resolve) => setTimeout(() => resolve(true), ms))
	const simulateLeftClick = el => { 
		el.dispatchEvent(new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
      view: window,
      button: 0, // 0 indicates the left mouse button
    }))
		el.click()
	}

	function doSub() {
		const subButton = document.querySelector('.chat-join:not(.hide)')
		if (!subButton) return 'OK'
		return simulateLeftClick(subButton)
	}
	
	async function autoSub() {
		while(doSub() !== 'OK') await waitMs(10000)
		dbg('Подписка успешна:', location.hash)
	}
	return autoSub()
}

async function blumAutoPlay() {

  let GAME_SETTINGS = {
    minBombHits: Math.floor(Math.random() * 2),
    minIceHits: Math.floor(Math.random() * 2) + 2,
    flowerSkipPercentage: Math.floor(Math.random() * 11) + 15,
    minDelayMs: 500,
    maxDelayMs: 999,
    autoClickPlay: true,
    dogsProbability: (98 + Math.random()) / 100,
    checkForUpdates: true
  }

  const originalArrayPush = Array.prototype.push

  let gameStats = {
		score: 0,
		bombHits: 0,
		iceHits: 0,
		dogsHits: 0,
		flowersSkipped: 0,
		isGameOver: false,
	}

	Array.prototype.push = function(...items) {
		items.forEach(item => handleGameElement(item))
		return originalArrayPush.apply(this, items)
	}

	function handleGameElement(item) {
		const originalArrayPush = Array.prototype.push;
	  Array.prototype.push = function(...items) {
		  items.forEach(item => handleGameElement(item))
		  return originalArrayPush.apply(this, items)
	  }
  }

	function handleGameElement(item) {
		if (!item || !item.asset) return

		const {
			assetType
		} = item.asset;
		switch (assetType) {
			case "CLOVER":
				processFlower(item)
				break
			case "BOMB":
				processBomb(item)
				break
			case "FREEZE":
				processIce(item)
				break
			case "DOGS":
				processDogs(item)
				break
		}
	}

  function processFlower(item) {
		const shouldSkip = Math.random() < (GAME_SETTINGS.flowerSkipPercentage / 100);
		if (shouldSkip) {
			gameStats.flowersSkipped++
		} else {
			gameStats.score++
			clickElement(item)
		}
	}

	function processBomb(item) {
		if (gameStats.bombHits < GAME_SETTINGS.minBombHits) {
			gameStats.score = 0
			clickElement(item)
			gameStats.bombHits++
		}
	}

	function processIce(item) {
		if (gameStats.iceHits < GAME_SETTINGS.minIceHits) {
			clickElement(item)
			gameStats.iceHits++
		}
	}

	function processDogs(item) {
		if (Math.random() < GAME_SETTINGS.dogsProbability) {
			clickElement(item)
			gameStats.dogsHits++
		}
	}

	function clickElement(item) {
		const createEvent = (type, EventClass) => new EventClass(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 1,
			isPrimary: true,
			pressure: type === 'pointerdown' ? 0.5 : 0
		})

		setTimeout(() => {
			if (typeof item.onClick === 'function') {
				if (item.element) {
					['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(type => {
						item.element.dispatchEvent(createEvent(type, type.startsWith('pointer') ? PointerEvent : MouseEvent))
					})
				}
				item.onClick(item)
			}
			
			item.isExplosion = true
			item.addedAt = performance.now()
		}, getClickDelay())
	}

  function getClickDelay() {
		const minDelay = GAME_SETTINGS.minDelayMs || 500
		const maxDelay = GAME_SETTINGS.maxDelayMs || 1000
		return Math.random() * (maxDelay - minDelay) + minDelay
	}

  function checkGameCompletion() {
		const rewardElement = document.querySelector('#app > div > div > div.content > div.reward');
		if (rewardElement && !gameStats.isGameOver) {
			gameStats.isGameOver = true
			resetGameStats()
		}
	}

	function resetGameStats() {
		gameStats = {
			score: 0,
			bombHits: 0,
			iceHits: 0,
			dogsHits: 0,
			flowersSkipped: 0,
			isGameOver: false,
		}
	}

	function getNewGameDelay() {
		return Math.floor(Math.random() * (GAME_SETTINGS.maxDelayMs - GAME_SETTINGS.minDelayMs + 1) + GAME_SETTINGS.minDelayMs)
	}
  
  function doPlay() {
    if (document.querySelector('button.kit-pill.reset.is-disabled.is-type-white.pill')) return 'OK'

    // checkGameCompletion()
		const playButtons = document.querySelectorAll('button.kit-button.is-large.is-primary, button.kit-pill.reset.is-type-white.pill')

		playButtons.forEach(button => {
			if (GAME_SETTINGS.autoClickPlay && button.textContent.trim().length > 0) {
				setTimeout(() => {
					gameStats.isGameOver = true
          if (gameStats.score) dbg('Игра сыграна, заработано монет:', gameStats.score)
					resetGameStats()
          clickLog(button, 'Запускаем новую игру')
				}, getNewGameDelay())
			}
		})
	}

  async function autoPlay () {
		// if (!await enterInvest()) return true
		while(doPlay() !== 'OK') await waitMs(2000)
		dbg('Задание выполнено. Баланс:', price2num(document.querySelector('.pages-wallet-asset:nth-child(2) .balance')?.innerText))
		return true
	}
	return autoPlay()
}

async function bybitMineSweeperGame() {
    // Функция для ожидания появления игрового поля
    function waitForGameBoard() {
      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          const gameBoardXPath = '/html/body/div[2]/section';
          const gameBoardResult = document.evaluate(
            gameBoardXPath,
            document,
            null,
            XPathResult.FIRST_ORDERED_NODE_TYPE,
            null
          );
          const gameBoard = gameBoardResult.singleNodeValue;

          if (gameBoard) {
            clearInterval(checkInterval);
            setTimeout(() => {
              resolve(gameBoard);
            }, 200);
          }
        }, 150);
      });
    }

    function parseGameBoard() {
      const gameBoardXPath = '/html/body/div[2]/section';
      const gameBoardResult = document.evaluate(
        gameBoardXPath,
        document,
        null,
        XPathResult.FIRST_ORDERED_NODE_TYPE,
        null
      );
      const gameBoard = gameBoardResult.singleNodeValue;

      if (!gameBoard) {
      //  console.error('Игровое поле не найдено');
        return [];
      }

      // Ищем все ячейки внутри игрового поля
      const cellSelector = './/div[contains(@class, "_field_")]';
      const cellsSnapshot = document.evaluate(
        cellSelector,
        gameBoard,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );

      const totalCells = cellsSnapshot.snapshotLength;
      const totalRows = 9;
      const totalColumns = 6;

      if (totalCells !== totalRows * totalColumns) {
      //  console.error('Неожиданное количество ячеек на поле');
        return [];
      }

      let boardState = [];

      for (let rowIndex = 0; rowIndex < totalRows; rowIndex++) {
        let currentRowData = [];
        for (let colIndex = 0; colIndex < totalColumns; colIndex++) {
          const cellIndex = rowIndex * totalColumns + colIndex;
          const cell = cellsSnapshot.snapshotItem(cellIndex);
          let currentCellData = {};
          const cellClass = cell.getAttribute('class');
          const isOpen = cellClass.includes('open');

          if (isOpen) {
            const img = cell.querySelector('img');
            if (img) {
              const altText = img.getAttribute('alt');
              if (altText) {
                if (altText.startsWith('Coin')) {
                  // Ячейка с числом мин вокруг
                  const minesAround = parseInt(altText.replace('Coin ', ''));
                  currentCellData = { type: 'number', value: minesAround };
                } else if (altText === 'Block') {
                  // Закрытая ячейка (но не должна быть открытой)
                  currentCellData = { type: 'closed' };
                } else {
                  // Открытая пустая ячейка
                  currentCellData = { type: 'empty' };
                }
              } else {
                // Если altText нет, возможно это пустая ячейка
                currentCellData = { type: 'empty' };
              }
            } else {
              // Открытая пустая ячейка без изображения
              currentCellData = { type: 'empty' };
            }
          } else {
            // Закрытая ячейка
            currentCellData = { type: 'closed' };
          }

          currentRowData.push(currentCellData);
        }
        boardState.push(currentRowData);
      }

      return boardState;
    }

  let isClicking = false;

  function clickPlayNowButton() {
    const interval = setInterval(() => {
      const playNowButton = document.querySelector('button.btn.primary-btn._button_1a7vv_65');

      if (playNowButton && playNowButton.textContent.trim() === 'Play Now') {
        playNowButton.click();
        console.log('Нажата кнопка "Play Now".');
        clearInterval(interval);
      }
    }, Math.random() * (3000 - 2000) + 2000);
  }

  clickPlayNowButton();

  // Функция для поиска и клика по монете
  function searchAndClickCoin() {
    const coinElement = document.querySelector('div img[src^="/assets/MNT"]');
    
    if (coinElement) {
      console.log('Найдена монета:', coinElement.src);
      try {
        coinElement.click();
        console.log('Выполнен клик по монете');
      } catch (error) {
        console.error('Ошибка при попытке клика:', error);
      }
    } else {
    }
  }

  setInterval(searchAndClickCoin, 1000);

  // Функция для клика по ячейке
  function clickCell(row, col) {
      if (isClicking) {
      //    console.log('Пропуск клика, так как клик уже выполняется.');
          return;
      }

      isClicking = true;

      const gameBoardXPath = '/html/body/div[2]/section';
      const gameBoardResult = document.evaluate(
          gameBoardXPath,
          document,
          null,
          XPathResult.FIRST_ORDERED_NODE_TYPE,
          null
      );
      const gameBoard = gameBoardResult.singleNodeValue;

      if (!gameBoard) {
      //    console.error('Игровое поле не найдено для клика');
          isClicking = false;
          return;
      }

      const cellSelector = './/div[contains(@class, "_field_")]';
      const cellsSnapshot = document.evaluate(
          cellSelector,
          gameBoard,
          null,
          XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
          null
      );

      const totalRows = 9;
      const totalColumns = 6;
      const totalCells = cellsSnapshot.snapshotLength;

      if (totalCells !== totalRows * totalColumns) {
      //    console.error('Неожиданное количество ячеек на поле при клике');
          isClicking = false;
          return;
      }

      const cellIndex = row * totalColumns + col;
      const cell = cellsSnapshot.snapshotItem(cellIndex);
      const randomDelay = Math.floor(Math.random() * (3000 - 300 + 1) + 300);

      if (cell) {
          setTimeout(() => {
              cell.click();
          //    console.log(`Кликнули по ячейке (${row}, ${col}), задержка ${randomDelay} мс`);
              isClicking = false;
          }, randomDelay);
      } else {
      //    console.error(`Ячейка с индексом ${cellIndex} не найдена`);
          isClicking = false;
      }
  }

    // Функции для решения сапера
  function solve_minesweeper(field) {
    field = JSON.parse(JSON.stringify(field));
    const rows = field.length;
    const cols = field[0].length;

    let changed = true;
    while (changed) {
      changed = false;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          let cell = field[row][col];
          if (cell['type'] === 'number') {
            let minesAround = cell['value'];
            let neighbors = get_neighbors(field, row, col);
            let closedNeighbors = neighbors.filter(
              (n) =>
                field[n[0]][n[1]]['type'] === 'closed' &&
                !field[n[0]][n[1]].hasOwnProperty('flagged')
            );
            let flaggedNeighbors = neighbors.filter((n) =>
              field[n[0]][n[1]].hasOwnProperty('flagged')
            );

            if (minesAround === flaggedNeighbors.length + closedNeighbors.length) {
              for (let n of closedNeighbors) {
                if (!field[n[0]][n[1]].hasOwnProperty('flagged')) {
                  field[n[0]][n[1]]['flagged'] = true;
                  changed = true;
                }
              }
            } else if (minesAround === flaggedNeighbors.length) {
              for (let n of closedNeighbors) {
                if (!field[n[0]][n[1]].hasOwnProperty('safe')) {
                  field[n[0]][n[1]]['safe'] = true;
                  changed = true;
                }
              }
            }
          }
        }
      }
    }

    let safeCells = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let cell = field[row][col];
        if (cell.hasOwnProperty('safe') && cell['type'] === 'closed') {
          safeCells.push({ row: row, col: col });
        }
      }
    }

    if (safeCells.length > 0) {
      return { action: 'click', row: safeCells[0].row, col: safeCells[0].col };
    }

    let minProbability = 1.0;
    let minCell = null;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (field[row][col]['type'] === 'closed' && !field[row][col].hasOwnProperty('flagged')) {
          let prob = estimate_mine_probability(field, row, col);
          if (prob < minProbability) {
            minProbability = prob;
            minCell = { row: row, col: col };
          }
        }
      }
    }

    if (minCell) {
      return { action: 'click', row: minCell.row, col: minCell.col };
    }

    return { action: 'finish' };
  }

  function get_neighbors(field, row, col) {
    let neighbors = [];
    for (let i = Math.max(0, row - 1); i <= Math.min(field.length - 1, row + 1); i++) {
      for (let j = Math.max(0, col - 1); j <= Math.min(field[0].length - 1, col + 1); j++) {
        if (i !== row || j !== col) {
          neighbors.push([i, j]);
        }
      }
    }
    return neighbors;
  }

  function estimate_mine_probability(field, row, col) {
    let total_prob = 0;
    let count = 0;
    let neighbors = get_neighbors(field, row, col);

    for (let n of neighbors) {
      let n_row = n[0];
      let n_col = n[1];
      let n_cell = field[n_row][n_col];
      if (n_cell['type'] === 'number') {
        let minesAround = n_cell['value'];
        let closedNeighbors = get_neighbors(field, n_row, n_col).filter(
          (nb) =>
            field[nb[0]][nb[1]]['type'] === 'closed' &&
            !field[nb[0]][nb[1]].hasOwnProperty('flagged')
        );
        let flaggedNeighbors = get_neighbors(field, n_row, n_col).filter((nb) =>
          field[nb[0]][nb[1]].hasOwnProperty('flagged')
        );

        let remaining_mines = minesAround - flaggedNeighbors.length;
        let remaining_cells = closedNeighbors.length;

        if (closedNeighbors.some(nb => nb[0] === row && nb[1] === col) && remaining_cells > 0) {
          let prob = remaining_mines / remaining_cells;
          total_prob += prob;
          count += 1;
        }
      }
    }

    return count > 0 ? total_prob / count : 0.5;
  }

  // Функция для нажатия на кнопку "Play Again" каждые 3500 мс
  async function clickPlayAgainPeriodically() {
      const interval = setInterval(() => {
          const buttons = document.querySelectorAll('.btn.primary-btn');
          buttons.forEach(button => {
              if (button.textContent.trim() === 'Play Again') {
                  button.click();
              }
          });
      }, 3500);
  }

  clickPlayAgainPeriodically();

  // Функция для нажатия на кнопку
  async function clickUntilDisappear(buttonXPath) {
      return new Promise((resolve) => {
          const interval = setInterval(() => {
              const buttonResult = document.evaluate(
                  buttonXPath,
                  document,
                  null,
                  XPathResult.FIRST_ORDERED_NODE_TYPE,
                  null
              );
              const button = buttonResult.singleNodeValue

              if (button) {
                  button.click()
              //    console.log('Кнопка нажата. Ждем её исчезновения...');
              } else {
                  clearInterval(interval)
              //    console.log('Кнопка исчезла.');
                  resolve()
              }
          }, 1000)
      });
  }

  async function main() {
      while (true) {
          try {
              // Проверяем наличие кнопки "Play Again"
              const playAgainButton = document.querySelector('button.btn.primary-btn');
              if (playAgainButton && playAgainButton.textContent.trim() === 'Play Again') {
                  console.log('Игра завершена. Нажимаем кнопку "Play Again".');
                  playAgainButton.click();
                  await new Promise(r => setTimeout(r, 1000));
                  continue;
              }

              await waitForGameBoard();

              const boardState = parseGameBoard();

              if (boardState.length === 0) {
                  const buttonXPath = '//*[@id="root"]/div[3]/div/button';
                  await clickUntilDisappear(buttonXPath);
                  continue;
              }

              const solution = solve_minesweeper(boardState);

              if (solution && solution.action === 'click' && solution.row !== undefined && solution.col !== undefined) {
                  clickCell(solution.row, solution.col);
              } else if (solution && solution.action === 'finish') {
                  console.log('Игра завершена. Ожидаем появления кнопки "Play Again".');
              } else {
                  // console.error('Некорректный ответ от функции');
              }
          } catch (error) {
              // console.error('Неожиданная ошибка в main:', error);
          }
          
          // Небольшая задержка перед следующей итерацией
          await new Promise(r => setTimeout(r, 500));
      }
  }

  setTimeout(main, 1000);
}

function boomAutoInvest() {
	async function enterInvest() {
		const dailyReward = document.querySelector('.ant-modal-body button')
		if (dailyReward) dailyReward.click()
		const closeButton = document.querySelector('img[src="images/icons/times.svg"]')
		if (closeButton) closeButton.click()
		const investTask = document.querySelector('[href="/income"]')
		if (!investTask) return
		while(!investTask.ariaCurrent) {
			investTask.click()
			await waitMs(500)
		}
		const modalContent = document.querySelector('.ant-modal-content')
		if (modalContent) modalContent.outerHTML = ''
		document.querySelector('button').click()
		await waitMs(500)
		const alreadyInvested = document.querySelector('header')
		if (alreadyInvested && alreadyInvested.innerText.length > 4) {
			console.log(`${(new Date).toLocaleTimeString()} %cИнвестиции уже работают в: ${alreadyInvested.innerText}!`, 'color: green')
			return true
		}
		document.querySelectorAll('button').forEach(async (button) => {
			button.click()
			waitMs(500)
		})
		return await waitMs(500)
	}
	async function doInvest() {
    // Closed ShadowRoot - document.body.nextElementSibling.shadowRoot === null
		const adsInProgress = (document.querySelector('[class^=_banner]') || document.body.nextElementSibling?.shadowRoot === null)
		if (adsInProgress) return
		const adButton = document.querySelectorAll('button')[7]
		if (adButton) {
			console.log(`${(new Date).toLocaleTimeString()} %cЗапускаем рекламу`, 'color: green')
			return adButton.click()
		}
		const percentButtons = document.querySelectorAll('.ant-slider-mark-text')
		if (percentButtons?.length) {
			console.log(`${(new Date).toLocaleTimeString()} %cРеклама просмотрена. Активируем 100% инвестиции`, 'color: green')
			percentButtons[percentButtons.length-1].click()
			await waitMs(1000)
      const newInvestment = document.querySelector('input').value
			console.log(`${(new Date).toLocaleTimeString()} %cИнвестируем: ${newInvestment}`, 'color: green')
			return document.querySelector('button').click()
			// return 'OK'
		}
		const adsX2button = document.querySelectorAll('button')[1]
		if (adsX2button && adsX2button.innerText.replaceAll('\n', '') === 'ADSx2') {
			console.log(`${(new Date).toLocaleTimeString()} %cАктивируем x2 бонус`, 'color: green')
      return adsX2button.click()
    }
		const confirmButton = document.querySelector('button')
		if (confirmButton) {
			confirmButton.click()
			console.log(`${(new Date).toLocaleTimeString()} %cПодтверждаем инвестиции`, 'color: green')
		}
		console.log(`${(new Date).toLocaleTimeString()} %cЗадание выполнено. Выключаем таймер`, 'color: green')
		return 'OK'
	}
	async function autoInvest () {
		if (!await enterInvest()) return true
		while(await doInvest() !== 'OK') await waitMs(2000)
		console.log('Задание выполнено')
		return true
	}
	return autoInvest()
}

async function bumsAutoPlay() {
  const maxPayBackHours = 30000
  function closeModal() {
    const modalButtons = Array.from(document.querySelectorAll('[role=dialog] button'))
    if (modalButtons.length) {
      // dbg(modalButtons, modalButtons.length)
      const modalButton = modalButtons.find(modal => isElementVisible(modal))
      if (modalButton) {
        clickLog(modalButton, 'Закрываем модальное окно')
        return true
      }
    }
    // dbg('Модальное окно не найдено')
    return false
  }

  async function doCombo(comboIDs) {
    if (!comboIDs?.length) {
      dbg('Комбо карты неизвестны...')
      return 'OK'
    }
    const enterCity = Array.from(document.querySelectorAll('[role=tab]')).find(tab => tab.querySelector('[src*=earn]'))
    if (!enterCombo) {
      dbg('Не найден вход в комбо-сити!')
      return 'OK'
    }
    if(enterCombo.ariaSelected !== 'true') return clickLog(enterCombo, 'Входим в комбо-сити')
    const enterCombo = document.querySelector('.layer.lottery')
    if (enterCombo) return clickLog('.layer.lottery')

    const comboCards = document.querySelectorAll('.card')
    if (!comboCards.length) {
      dbg('Комбо карты не найдены!')
      return 'OK'
    }

    const comboDisabled = document.querySelector('.van-button--disabled')
    if (comboDisabled && comboDisabled.innerText.includes('over')) return 'OK'
    const confirmButton = document.querySelector('.vant-btn-check')
    if (confirmButton) {
      clickLog(confirmButton, 'Подтверждаем комбо')
      await waitMs(2000)
      clickLog(document.querySelector('.back-button'), 'Выходим из комбо')
      return 'OK'
    }
    for (const cardId of comboIDs) {
      const card = document.querySelector(`.card:nth-child(${cardId})`)
      if (card) {
        clickLog(card, 'Выбиираем комбо-карту:', cardId)
        await waitMs(2000)
      }
    }
  }

  async function enterBuy() {
    const autoBuyEnter = document.querySelector('img[src*=upgrade]')
    autoBuyEnter.click()
    await waitMs(2000)
    const autoBuyTabs = document.querySelector('[role=tablist]')?.children
    for (tab of autoBuyTabs) {
      tab.click()
      await waitMs(500)
    }
    return 'OK'
  }

  async function doBuy() {
    if (closeModal()) return
    const backButton = document.querySelector('.back-button')
    if (backButton) return clickLog(backButton, 'Новый уровень!')

    const myBalance = price2num(document.querySelector('.balance-view .balance-value')?.innerText)
    if (!myBalance) {
      err('Не обнаружен баланс:', myBalance)
      return 'OK'
    }
    dbg('Баланс:', myBalance)
    const confirmButton = document.querySelector('.vant-btn')
    if (isElementVisible(confirmButton)) return confirmButton.click()
    const buyItems = Array.from(document.querySelectorAll('.Item:not(.upgrade-item-active')).map(el => { 
      const profit = price2num(el.querySelector('.coin').innerText)
      const cost = price2num(el.querySelector('.coin-num').innerText)
      return {
        el,
        name: el.querySelector('.desc span').innerText,
        level: parseInt(el.querySelector('.level').innerText, 10),
        profit,
        cost,
        payBackHours: Math.floor(cost / profit)
      }
    }).slice(5)
      .filter(a => a.el && a.payBackHours < maxPayBackHours && a.cost < myBalance)
      .sort((a, b) => a.payBackHours > b.payBackHours)
    const buyItem = buyItems[0]
    if (!buyItem) {
      dbg('Карта для покупки не найдена')
      return 'OK'
    }

    const { name, level, cost, profit, payBackHours } = buyItem
    if (buyItem.cost < myBalance) {
      dbg(`Закупаем карту ${name} Уровень: ${level} Цена: ${cost} Профит: ${profit} Часов для возврата: ${payBackHours}/${maxPayBackHours}`)
      return buyItem.el.click()
    }
    dbg (`Баланс: ${myBalance}`)
    dbg (`Недостаточно баланса для покупки карты ${name} Уровень: ${level} Цена: ${cost} Часов для возврата: ${payBackHours}/${maxPayBackHours}`)
    return 'OK'
  }

  async function autoPlay () {
    for (let tries = 1; tries <= 3; tries++) {
      try {
        if(await enterBuy() === 'OK') break
      } catch (e) {
        err('Не удалось войти в автопокупку:', e)
        return true
      }
    }

    while(await doBuy() !== 'OK') await waitMs(2000)
		dbg('Задание выполнено')
    return true
	}
	return autoPlay()
}

function claytonAutoPlay() {
	if (!window.dbg) window.dbg = console.log
	const waitMs = (ms) => new Promise((resolve) => setTimeout(() => resolve(true), ms))
	const clickLog = (el, ...text) => { dbg(text); return el.click() }
	const keys = [ 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown' ]

	let totalReward = 0
	let nextKey = 0
	function getGameTickets() {
		let tickets
		switch (location.pathname) {
			case '/': tickets = document.querySelectorAll('.user-stats-detail')[1]; break
			case '/games': tickets = document.querySelector('.tickets-info.attempts'); break
		}
		if (!tickets) return
		return parseInt(tickets.innerText, 10)
	}

	function enterGames() {
		if (location.pathname.startsWith('/games')) return true

		const gamesEnter = document.querySelector('[href="/games"]')
		if (gamesEnter) return gamesEnter.click()
	}
	function startGame(gameName) {
		switch (gameName) {
			case '1024': if (document.querySelector('.board')) return 'OK'; break
		}		
		if (!enterGames()) return
		const gameCard = Array.from(document.querySelectorAll('.game-item')).find(card => card.innerText.includes(gameName))
		if (!gameCard) return dbg(`Game ${gameName} not found`)
		const playButton = gameCard.querySelector('button')
		if (!playButton) { return dbg('GameCard found / playbutton not found', gameCard, playButton) }
		clickLog(playButton, 'Choosing game:', gameName)
	}

	function simulateKeyPress(elem, key) {
   	const event = new KeyboardEvent('keydown', {
	    key: key,
	    code: key,
	    keyCode: key === 'ArrowUp' ? 38 : key === 'ArrowDown' ? 40 : key === 'ArrowLeft' ? 37 : 39,
	    view: window,
	    bubbles: true,
	    cancelable: true,
    })
    elem.dispatchEvent(event)
  }
  function play1024() {
  	const gameDone = document.querySelector('.back-to-menu')
  	if (gameDone) {
  		clickLog(gameDone, 'Игра сыграна')
  		return 'OK'
  	}
	  // if (claimReward) {
	  //	const reward = document.querySelector('.reward').innerText.split('\n')[0]
	  //	totalReward += parseInt(reward, 10)
	  //	console.log(`${(new Date).toLocaleTimeString()} %cНаграда: +${reward} Итого: ${totalReward} CL`, 'color: green')
	  //	return claimReward.click()
	  // }
  	// if (claimReward) return claimReward.click()
	  const board = document.querySelector('.board')
	  if (!board) return 'OK'
	  // const key = keys[Math.floor(Math.random() * keys.length)]
	  nextKey++
		if (!keys[nextKey]) nextKey = 0
	  const key = keys[nextKey]
	  // dbg(`Отправляем клик: ${key}`)
	  return simulateKeyPress(board, key)
  }
	async function autoPlay () {
		let gameTickets = 0
		do {
			while(startGame('1024') !== 'OK') await waitMs(2000)
			while(play1024() !== 'OK') await waitMs(100)
			await waitMs(2000)
			gameTickets = getGameTickets()
			dbg('Осталось тикетов:', getGameTickets())
		} while (gameTickets > 0)
		dbg('Задание выполнено')
		return true
	}
	return autoPlay()
}

function goatsAutoPlay () {
	if (!window.dbg) window.dbg = console.log
	const waitMs = window.waitMs || (ms => new Promise((resolve) => setTimeout(() => resolve(true), ms)))
	const clickLog = (el, ...text) => { dbg(text); return el.click() }

  let status = 'main', tasksTab = 0

	function enterNav(navTo = status) {
		let navTabId = 0
		switch (navTo) {
			case 'main': navTabId = 0; break
			case 'quests': navTabId = 2; break
		}

		const selector = `[data-index="${navTabId}"]`
		const navsEnter = document.querySelectorAll(selector)
		if (!navsEnter) {
			dbg('Не найдено меню:', navTo, selector)
			return 'FAIL'			
		}
		const navEnter = navsEnter[navsEnter.length-1]
		if (!navEnter) {
			dbg('Невозможно открыть вкладку:', navTo, selector)
			return 'FAIL'
		}
		if (navEnter.ariaSelected !== 'true') return clickLog(navEnter, 'Входим в задания')
		return 'OK'
	}

	function doCinema() {
		return doVideoTask('cinema')
	}

	function doDaily() {
		return doVideoTask('checkin')
	}

	function doVideoTask(taskName = 'cinema') {
		function inTask(taskName) {
			switch (taskName) {
				case 'cinema': return document.querySelector('[src*="cinema/ad"]') || document.querySelector('[src*="the-end"]')
				case 'checkin': return document.body.innerText.includes('Daily Check-in')
			}
		}

		if (status !== taskName) {
			if (inTask(taskName)) { 
				status = taskName
				return dbg('Новый статус:', taskName)
			}

			const enterNavResult = enterNav('main')
			if (enterNavResult !== 'OK') return enterNavResult === 'FAIL' ? 'OK' : enterNavResult

			const enterTask = document.querySelector(`[srcset*=${taskName}]`)
			if (enterTask) return clickLog(enterTask, 'Входим в задание', taskName)
			return dbg('Собираемся выполнить задание:', taskName)
		}

    if (autoCloseAds()) return

		const startTask = document.querySelector('button')
		if (startTask) return clickLog(startTask, 'Смотрим видео')

		const leaveTask = document.querySelector('.chakra-icon')
		if (leaveTask) {
			status = 'main'
			clickLog(leaveTask.parentNode, 'Выходим из задания')
			return 'OK'
		}
	}

	function doTasks() {
    const skipTasks = [ 
      //'Earn $GOATS every 1' 
    ]
    if (autoCloseAds()) return

    const enterNavResult = enterNav('quests')
		if (enterNavResult !== 'OK') return enterNavResult === 'FAIL' ? 'OK' : enterNavResult

		const runTask = Array.from(document.querySelectorAll('button[style*=chakra]')).find(taskButton =>
      !skipTasks.find(excludeTask => taskButton.parentNode.parentNode.innerText.includes(excludeTask))
    )
		if (runTask) {
			if (runTask.disabled) return
			return clickLog(runTask, 'Выполняем задание')
		}

		tasksTab++
		const tabs = document.querySelectorAll('[role=tablist] .chakra-tabs__tab')
		if (tasksTab < tabs.length) return clickLog(tabs[tasksTab], 'Включаем следующую вкладку:', tasksTab)

		enterNav('main')
		return 'OK'
	}
	async function autoPlay () {
		while(await doTasks() !== 'OK') await waitMs(2000)
		while(await doCinema() !== 'OK') await waitMs(2000)
		while(await doDaily() !== 'OK') await waitMs(2000)
		dbg('Задание выполнено')
		return true
	}
	return autoPlay()
}

async function icebergAutoAds() {
  function enterTasks() {

    const navLink = document.querySelector('.navlink[href="/tasks"]:not(.active)')
    if (navLink) return clickLog(navLink, 'Переходим в задания')
    return 'OK'
  }

  function doAds () {
    // if (enterTasks() !== 'OK') return

    const adsButton = document.querySelector('.adsgram-task .chakra-link')
    if (adsButton) {
      if (!isElementVisible(adsButton)) return
      return clickLog(adsButton, 'Запускаем рекламу')
    }
    return 'OK'
  }

  async function autoAds () {
    while (enterTasks() !== 'OK') await waitMs(1000)
    while (doAds() !== 'OK') await waitMs(10000)
    dbg('Задание выполнено')
    return true
  }
  return autoAds()
}

async function dropeeAutoPlay(evaluateArgs = {}) {
  dbg('evaluateArgs:', typeof evaluateArgs, Object.keys(evaluateArgs), evaluateArgs)
  const { DEV } = evaluateArgs
  dbg('Запускаем dropeeAutoPlay. DEV=', DEV)
  const clickLog = (el, ...text) => { dbg(text); return el.click() }
  if (!window.findByText) window.findByText = gBot.findByText
  if (!window.isElementVisible) window.isElementVisible = gBot.isElementVisible
  if (!window.findVisibleElement) window.findVisibleElement = gBot.findVisibleElement
  const getEnterAdsButton = () => { const b = findByText('Watch Ads'); if (b) { b.scrollIntoView(); return b } }
  const getDailyClaimButton = () => { const b = findByText('Daily check-in'); if (b) { b.scrollIntoView(); return b } }
  const findDailyTask = () => Array.from(document.querySelectorAll('.rounded-xl:has([d^="M9.00005"])')).find(t => {
    tasksName.find(tn => { 
        const tName = t.innerText
        return tName.startsWith(tn) && !state.tasksDone.includes(tName)
    })
  })

  const tasksName = [
    'Tap for',
    'Poke 1 friend',
    'Daily check-in',
    'Spin the wheel',
    'React',
    'Comment',
    'Like',
    'Post'
  ]
  const state = {
    inTask: '',
    taskCard: '',
    tasksDone: [],
    clearTask: function () {
      this.inTask = ''
      this.taskCard = ''
    }
  }

  // function getConfirmAdsButton() {
  //   return findByText('Watch Ad', { last: true } )
  // }

  async function doDailyTasks() {
    dbg ('Переходим к дневным заданиям. Текущее задание:', state.inTask)
    if (autoCloseModal()) return
    
    const claimReward = findByText('Claim', { last: true })
    if (claimReward) return clickLog(claimReward, 'Забираем награду')

    if (!state.inTask) {
      if (enterTasks() !== 'OK') return
      state.taskCard = findDailyTask()
      if (state.taskCard) {
        state.inTask = tasksName.find(tn => state.taskCard.innerText.startsWith(tn))
        dbg('Переходим к заданию:', state.inTask)
        return clickLog(state.taskCard, 'Открываем задание:', state.inTask)
      }
    }

    let result
    switch (state.inTask) {
      case 'Tap for':
        result = await doTaps()
        break        
      case 'Poke 1 friend':
        result = await doPokeFriend()
        break        
      case 'Daily check-in': 
        result = await doDailyCheckIn()
        break
      case 'Spin the wheel':
        result = await doSpins()
        break
      case 'React':
      case 'Comment':
      case 'Like':
      case 'Post':
        result = await doSimpleClick()
        break
      default: 
        dbg('Дневные задания выполнены!')
        return 'OK'
    }

    if (result === 'OK') {
      dbg('Задание выполнено:', state.inTask)
      state.tasksDone.push(state.inTask)
      state.clearTask()
      return
    }
  }

  async function doSimpleClick() {
    const likeButton = document.querySelector('.l-button')
    if (likeButton) { 
      clickLog(likeButton, 'Кликаем на LIKE/REACT')
      return 'OK'
    }
  }


  async function doSpins() {
    if (autoCloseModal()) return
    const redButtonSelector = '.bg-red-dark button'
    const spinButton = document.querySelector(redButtonSelector)
    if (spinButton) {
      dbg('Долгий клик на SPIN button')
      const result = await makeTaps({
        tapSelector: redButtonSelector,
        energySelector: redButtonSelector,
        longTap: true,
        taps: [1, 1],
        lowEnergy: 10,
        timeout: -1
      })
      dbg('Спины прокручены:', result)
      return 'OK'
    }

    const enterSpinsButton = document.querySelector('.pulsing-icon > img')
    if (enterSpinsButton) return clickLog(enterSpinsButton, 'Открываем SPINS')
    dbg('spinButton NOT found')
  }

  async function doTaps() {
    await makeTaps({ 
      // tapSelector: '[src*="clicker"]',
      tapSelector: 'img.object-contain',
      energySelector: '[src*="flash"] + div > span', 
      taps: [7000, 10000], 
      lowEnergy: 700 
    })
    return 'OK'
  }

  async function doPokeFriend() {
    // const claimButton = findByText('Poke')
    const claimButton = document.querySelector('div:not([class*=opacity]) > [src*=poke]')
    if (claimButton) { 
      clickLog(claimButton, 'Кликаем на POKE')
      return 'OK'
    }
    const noFriends = findByText('Get your first friend!')
    if (noFriends) {
      dbg('Друзья не найдены для POKE')
      return 'OK'
    }
  }

  async function doDailyCheckIn() {
    const alreadyClaimed = findByText('Come back tomorrow')
    // if (alreadyClaimed) { dbg('Награда уже получена'); history.back(); await waitMs(2000); return 'OK' }

    if (alreadyClaimed) { 
      dbg('Награда уже получена')
      return 'OK' 
    }
  }
  
  function enterTasks() {
    const enterAdsButton = getEnterAdsButton()
    dbg('enterAdsButton:', enterAdsButton)
    if (enterAdsButton) return 'OK'

    const navLink = findByText('Quests')
    if (navLink) return clickLog(navLink, 'Переходим в задания')
  }

  function autoCloseModal() {
    const modals = [ '[src*=sunglasses]', '[src*="/wheel"]:not(.absolute)', '.top-6.right-6.text-black', '.fixed.h-screen:has(svg)' ]
    for (const modalSelector of modals) {
      const modalElem = findVisibleElement(modalSelector)
      if (modalElem) {
        dbg('Закрываем модальное окно:', modalSelector)
        modalElem.click()
        return true
      }
    }
    return false
  }

  async function doAds () {
    // if (enterTasks() !== 'OK') return
    if (autoCloseModal()) return
    if (autoCloseAds()) return

    const enterAdsButton = getEnterAdsButton()
    if (!enterAdsButton) return 'OK'
    if (isElementVisible(enterAdsButton)) {
      clickLog(enterAdsButton, 'Нажимаем на смотреть рекламу')
      await waitMs(500)
    }

    const confirmAdsButton = document.querySelector('button')
    if (isElementVisible(confirmAdsButton), { checkRealVisible: false }) {
      const buttonText = confirmAdsButton.innerText
      if (!['CLAIM', 'WATCH'].find(adsText => buttonText.startsWith(adsText))) {
        dbg(`Реклама просмотрена: "${buttonText}" - Завершаем задание`)
        return 'OK'
      }
      if (buttonText.startsWith('WATCHING')) return dbg(buttonText)
      return clickLog(confirmAdsButton, 'Подтверждаем просмотр рекламы', buttonText)
    }

    // return 'OK'
  }

  async function autoAds () {
    // while (enterTasks() !== 'OK') await waitMs(1000)
    while (await doDailyTasks() !== 'OK') await waitMs(1000)
    // while (await doDailyCheckInOld() !== 'OK') await waitMs(1000)
    if (DEV === undefined || DEV) while (await doAds() !== 'OK') await waitMs(2000)
    while (await doSpins() !== 'OK') await waitMs(1000)
    dbg('Задание выполнено')
    return true
  }
  return autoAds()
}


async function zavodAutoPlay() {
  if (!window.dbg) window.dbg = console.dir
  if (!window.findByText) window.findByText = gBot.findByText
  if (!window.isElementVisible) window.isElementVisible = gBot.isElementVisible
  if (!window.findVisibleElement) window.findVisibleElement = gBot.findVisibleElement
  const clickLog = (el, ...text) => { dbg(text); return el.click() }

  // const state = {
  //   inTask: ''
  // }
  // const targetTeam = 'CLUB 50+'
  // const getEnterTasksButton = () => document.querySelector('div[p="0"]:has(svg > g[clip-path="url(#clip0_6535_35068)"])')
  const getEnterTeamButton = () => document.querySelectorAll('[bgcolor="transparent"] [fw="700"][color=light3]')[1]
  const getEnterTeamDropsButton = () => document.querySelectorAll('[p="0"]')[3]
  const getEnterTasksButton = () => document.querySelectorAll('[bgcolor="transparent"] [fw="700"][color=light3]')[2]
  // const getFirstTeamName = () => document.querySelector('[gap="15px"] [gap="5px"] > [color="light"]')?.innerText
  // const getRootEnterAdsButton = () => document.querySelectorAll('[fw="900"][color=light][ta="center"]')[1]
  // const getRootEnterAdsButton = () => { const b = document.querySelectorAll('[fw="900"][color=light][ta="center"]')[1]; if (b) { b.scrollIntoView(); return b } }
  const getEnterAdsButton = () => {
    // const texts = [ 'СМОТРЕТЬ ПРОМО', 'WATCH PROMO' ] 
    // const b = [...document.querySelectorAll('div > svg + div')].find(el => texts.find(text => el.innerText.includes(text)))
    const b = document.querySelector('[bgcolor*="linear"]')
    // const root = getRootEnterAdsButton()
    // dbg('findElsByText:', findNodesByText('СМОТРЕТЬ ПРОМО'))
    // const b = findByText('СМОТРЕТЬ ПРОМО', { root, last: false }) || findByText('WATCH PROMO', { root, last: false }); 
    // if (b) return b 
    if (b) { b.scrollIntoView(); return b }
  }
  const adsDone = () => { const b = findByText('Возвращайтесь завтра') || findByText('More trials tomorrow'); if (b) { b.scrollIntoView(); return b } }


  // function getConfirmAdsButton() {
  //   return findByText('Watch Ad', { last: true } )
  // }


  function enterTasks() {
    if (autoCloseModal()) return
    const enterTasksButton = getEnterTasksButton()
    if (enterTasksButton) return clickLog(enterTasksButton, 'Переходим в задания')
    if (findByText('HOT')) return 'OK'
  }

  // function checkMyTeam() {
    // const inTeam = document.querySelector('[clip-path="url(#clip0_3714_18304)"]')
    // if (!inTeam) {
    //   dbg('Не в клане')
    //   return 'NOT_IN_TEAM'
    // }
    // const myTeam = getFirstTeamName()
    // dbg('Мой клан:', myTeam)
    // if (targetTeam && !myTeam.startsWith(targetTeam)) {
    //   dbg('Хочу в клан:', targetTeam)
    //   return 'NEED_CHANGE_TEAM'
    // }
    // return 'OK'
  // }

  function changeTeam() {
    const inputName = document.querySelector('input#name')

    const enterChangeButton = document.querySelector('[bgcolor="#4E4E8F"]')
    if (enterChangeButton) return clickLog(enterChangeButton, 'Переходим в смену профсоюза')
  }

  function enterAirDrops() {
    if (autoCloseModal()) return
    // const inDrops = findByText('Создать дроп') || findByText('Create DROP')
    // const inDrops = document.querySelector('svg:has([clip-path="url(#clip0_12448_4056)"]) + div')
    const inDrops = document.querySelector('[fw="700"] + [gap="10px"] [lh="12px"]')
    // dbg('Находимся в дропах:', !!inDrops)
    if (inDrops) {
      dbg('Забираем дропы')
      return 'OK'
    }
    const enterTeamNavButton = getEnterTeamButton()
    if (isElementVisible(enterTeamNavButton)) return clickLog(enterTeamNavButton, 'Переходим в кланы')
    // if (state.inTask === 'changeTeam') {
      // changeTeam()
      // return 'OK'
      // return clickLog(enterDropsButton, 'Переходим к дропам')
    // }
    const enterDropsButton = getEnterTeamDropsButton()
    if (enterDropsButton) {
      // switch (checkMyTeam()) {
      //   case 'NOT_IN_TEAM': return 'OK'
      //   case 'NEED_CHANGE_TEAM':
      //     state.inTask = 'changeTeam'
      //     return 
      // }
      return clickLog(enterDropsButton, 'Переходим к дропам')
    }
  }

  function autoAirDrops() {
    const airDropReady = document.querySelector('[src^="/static/media/union-drop"]')
    if (!airDropReady) {
      dbg('Дропы клана собраны')
      history.back()
      history.back()
      return 'OK'
    }
    const airDropButton = document.querySelector('[bgcolor*="linear"]')
    if (airDropButton) return airDropButton.click()
  }

  function autoRemoveEls() {
    let removed = 0
    const selectors = [ '[id^=tads]' ]
    for (const selector of selectors) {
      const els = document.querySelectorAll(selector)
      if (!els.length) continue

      els.forEach(el => el.outerHTML = '')
      removed += els.length
    }
    return removed
  }

  function autoCloseModal() {
    // '[height="48px"][bgcolor*="linear"]'
    // 'div[p="0"]:has([d^="M19.5499"])'
    const modals = [ 
      '#ModalWrapperComponent [bgcolor*="linear"]', 
      '#ModalWrapperComponent [disablebgcolor="#28284D"]' 
    ]
    for (const modalSelector of modals) {
      const modalElem = findVisibleElement(modalSelector)
      if (modalElem) {
        dbg('Закрываем модальное окно:', modalSelector, modalElem.innerText)
        modalElem.click()
        return true
      }
    }
    return false
  }

  async function doAds () {
    if (gBot.pause) return
    // if (navigator.userAgent.includes('Linux')) return 'OK'
    // if (enterTasks() !== 'OK') return
    // dbg ('Проверяем рекламу')
    if (autoRemoveEls()) return
    if (autoCloseModal()) return
    // dbg('Закрыли модальное окно')
    if (autoCloseAds()) return
    // dbg('Закрыли рекламу')

    if (adsDone()) {
      dbg('Реклама просмотрена!')
      return 'OK'
    }
    // dbg('Задание выполнено:', adsDone())
    // const rootEnterAdsButton = getRootEnterAdsButton()
    const enterAdsButton = getEnterAdsButton()
    // if (!rootEnterAdsButton) return 'OK'
    // if (isElementVisible(enterAdsButton)) {
    // const ZPElement = findByText('ZP')
    
    // dbg('ZP Element:', ZPElement, isElementVisible(ZPElement))
    // dbg(`Кнопка рекламы найдена:  ${isElementVisible(rootEnterAdsButton)} ${isElementVisible(enterAdsButton, false)}`)
    // dbg('Enter Ads Button:', enterAdsButton.innerText, isElementVisible(enterAdsButton), isElementVisible(enterAdsButton, false))
    // const first = findByText('СМОТРЕТЬ ПРОМО', { last: false })
    // const last = findByText('СМОТРЕТЬ ПРОМО', { last: true })
    // dbg('First:', first, isElementVisible(first, { checkPartialVisible: true }), 'Last:', last, isElementVisible(last, { checkPartialVisible: true }))

    // dbg(document.body.innerText)
    // if (isElementVisible(rootEnterAdsButton) && isElementVisible(enterAdsButton, false)) return clickLog(enterAdsButton, 'Нажимаем на смотреть рекламу')
    if (isElementVisible(enterAdsButton, { checkPartialVisible: true })) {
      pointerTap(enterAdsButton)
      clickLog(enterAdsButton, 'Нажимаем на смотреть рекламу:', enterAdsButton.innerText)
      return await waitMs(10000)
    }
    // }
    // return 'OK'
  }

  async function autoAds () {
    while (enterAirDrops() !== 'OK') await waitMs(2000)
    while (autoAirDrops() !== 'OK') await waitMs(1000)

    while (enterTasks() !== 'OK') await waitMs(1000)
    // await waitMs(3000)
    // dbg(document.body.innerText)
    // while (await doAds() !== 'OK') await waitMs(1000)
    dbg('Задание выполнено')
    return true
  }
  return autoAds()
}


async function pawsTask() {
  if (!window.dbg) window.dbg = console.dir
  function enterTask() {
    const enterButton = document.querySelector('.type-select .type-item')
    if (enterButton && !enterButton.classList.contains('active')) {
      enterButton.click()
      return
    }
    return true
  }

  function doTask() {
    if (!enterTask()) return

    const claimButton = document.querySelector('.start-btn:not(.disabled)')
    if (claimButton) return clickLog(claimButton, 'Получаем награду')

    const taskNotCompleted = document.querySelector('.timer-con')
    if (!taskNotCompleted) return 'OK'
    // Вызов функции
    return emulateFiveFingerTouch()

    function createTouchEvent(type, touches) {
      const event = new TouchEvent(type, {
        touches: touches,
        targetTouches: touches,
        changedTouches: touches,
        bubbles: true,
        cancelable: true
      });
      document.dispatchEvent(event);
    
      // Логируем координаты для каждого события
      dbg(`Событие: ${type}`);
      touches.forEach(touch => {
        dbg(`Касание ${touch.identifier}: (${touch.clientX}, ${touch.clientY})`);
      });
    }
    
    // Функция для генерации случайного числа, не оканчивающегося на 0
    function getRandomNonZeroOffset() {
      let randomNumber;
      do {
        randomNumber = Math.floor(Math.random() * 21) - 10; // Случайное число от -10 до 10
      } while (randomNumber % 10 === 0); // Повторяем, если число оканчивается на 0
      return randomNumber;
    }
    
    function emulateFiveFingerTouch() {
      try {
        dbg("Функция emulateFiveFingerTouch вызвана");
    
        if (typeof TouchEvent === "undefined" || typeof Touch === "undefined") {
          dbg("Браузер не поддерживает TouchEvent или Touch.");
          return;
        }
    
        // Исходные позиции
        const positions = [
          { x: 100, y: 100 },
          { x: 300, y: 100 },
          { x: 500, y: 100 },
          { x: 100, y: 300 },
          { x: 300, y: 300 }
        ];
    
        // Добавляем случайное смещение к координатам
        const randomizedPositions = positions.map(pos => {
          const randomOffsetX = getRandomNonZeroOffset(); // Случайное число, не оканчивающееся на 0
          const randomOffsetY = getRandomNonZeroOffset(); // Случайное число, не оканчивающееся на 0
          return {
            x: pos.x + randomOffsetX,
            y: pos.y + randomOffsetY
          };
        });
    
        const touches = randomizedPositions.map((pos, index) => {
          return new Touch({
            identifier: index + 1,
            target: document.body,
            clientX: pos.x,
            clientY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            pageX: pos.x,
            pageY: pos.y
          });
        });
    
        // Логируем начальные координаты
        dbg("Начальные координаты:");
        touches.forEach(touch => {
          dbg(`Касание ${touch.identifier}: (${touch.clientX}, ${touch.clientY})`);
        });
    
        createTouchEvent("touchstart", touches);
    
        setTimeout(() => {
          const movedTouches = touches.map(touch => {
            const randomOffsetX = getRandomNonZeroOffset(); // Случайное число, не оканчивающееся на 0
            const randomOffsetY = getRandomNonZeroOffset(); // Случайное число, не оканчивающееся на 0
            return new Touch({
              identifier: touch.identifier,
              target: document.body,
              clientX: touch.clientX + randomOffsetX,
              clientY: touch.clientY + randomOffsetY,
              screenX: touch.screenX + randomOffsetX,
              screenY: touch.screenY + randomOffsetY,
              pageX: touch.pageX + randomOffsetX,
              pageY: touch.pageY + randomOffsetY
            });
          });
    
          // Логируем координаты после перемещения
          dbg("Координаты после перемещения:");
          movedTouches.forEach(touch => {
            dbg(`Касание ${touch.identifier}: (${touch.clientX}, ${touch.clientY})`);
          });
    
          createTouchEvent("touchmove", movedTouches);
        }, 500);
    
        setTimeout(() => {
          createTouchEvent("touchend", touches);
        }, 1000);
      } catch (error) {
        dbg("Ошибка в emulateFiveFingerTouch:", error);
      }
    }
  }

  async function autoTask() {
    while (doTask() !== 'OK') await waitMs(2000)
    dbg('Задание выполнено')
    return true
  }
  return autoTask()
}

async function xempireAutoBuy() {
  if (!window.dbg) window.dbg = console.dir
  function getIncome() {
    return document.querySelector('#profit').innerText.split('+')[1]
  }
  dbg('Доход в час:', getIncome())
  document.querySelector('.van-icon-fire').click()
  await waitMs(2000)
  const tabs = document.querySelector('[role=tablist]')
  if (tabs) {
    Array.from(tabs.children).forEach(tab => tab.click())
  }
  await waitMs(2000)
  const upgrades = document.querySelectorAll('.skillItem.clicked:not(.isSkillCantUpgrade)')
  dbg('Активируем апгрейды:', upgrades.length)
  upgrades.forEach(upgrade => upgrade.querySelector('.price').click())
  return await waitMs(upgrades.length * 1000)
}

function wCoinStaking () {
	if (!window.dbg) window.dbg = console.log
	const waitMs = window.waitMs || (ms => new Promise((resolve) => setTimeout(() => resolve(true), ms)))
	const clickLog = (el, ...text) => { dbg(text); return el.click() }

	let stakingBoxes
	function enterStaking() {
    const inStaking = document.querySelector('.stakes')
    if (inStaking) return 'OK'
		const enterStakingLink = document.querySelector('[src*=staking]')
		dbg('Входим в стейкинг?', enterStakingLink)
		if (enterStakingLink) return clickLog(enterStakingLink, 'Открываем задание-стейкинг')
    else history.back()
    return false
	}

	function doStaking() {
    const inStakingBox = document.querySelector('.staking-box')
    if (inStakingBox) {
      const newStakingBoxes = document.querySelectorAll('.staking-box.new')
      if (newStakingBoxes) {
        stakingBoxes = newStakingBoxes
        dbg('stakingBoxes:', stakingBoxes?.length)
      }
    }
   
    const claimReward = document.querySelector('.task-modal-reward')
		if (claimReward) {
			dbg('Забираем:', claimReward.innerText)
			const claimButton = document.querySelector('.app-modal-content-button')
			if (claimButton) return clickLog(claimButton, 'Подтверждаем')
		}

		const claimStake = document.querySelector('.claim-box')
		if (claimStake) return clickLog(claimStake, 'Стейкинг завершён. Забираем!')

		const stakeStartButton = document.querySelector('.staking-main-btn')
		if (stakeStartButton) return clickLog(stakeStartButton, 'Настраиваем стейкинг')

		const stakeConfirmButton = document.querySelector('.form-buttons:not(.btn-disabled) .main-button')
		if (stakeConfirmButton) return clickLog(stakeConfirmButton, 'Подтверждаем')

		const stakePercent = document.querySelectorAll('.percent')
		if (stakePercent && stakePercent.length) {
			const choosePercentId = stakingBoxes.length === 1 ? stakePercent.length-1 : getRandomInRange(0, stakingBoxes.length-2)
			dbg('Выбираем процент:', stakePercent[choosePercentId].innerText)
			return stakePercent[choosePercentId].click()
		}

		const stakeDays = document.querySelector('.custom-radio-button')
		if (stakeDays) return clickLog(stakeDays, 'Выбираем 3-дневный стейкинг')

		if (!stakingBoxes || !stakingBoxes.length) return 'OK'
		return clickLog(stakingBoxes[0], 'Открываем пул стейкинга. Осталось:', stakingBoxes.length)
	}
	async function autoStaking () {
    for (let tries = 1; tries <= 3; tries++) {
      if(await enterStaking() === 'OK') break
      await waitMs(1000)
    }
    // while(await doStaking() !== 'OK') await waitMs(1000)
		dbg('Задание выполнено')
    return true
	}
	return autoStaking()
}

function wcoinAutoDaily() {
  function getDaily() {
    const taskEnter = document.querySelector('.active-task')
    if (taskEnter) return taskEnter.click()
    const chooseActiveTasks = findByText('Active')
    if (chooseActiveTasks && !chooseActiveTasks.nextSibling?.classList.contains('underline')) {
      dbg('Выбираем активные задания')
      return chooseActiveTasks.click()
    }
    const claimReadySelector = '.claim-box-claim'
    const claimReady = document.querySelector(claimReadySelector)
    if (claimReady) {
      dbg('Забираем дневную награду')
      return touchTap(claimReady)
      // return makeTaps({ tapSelector: claimReadySelector, taps: [1, 3] })
    }
    return 'OK'
  }
  async function autoDailyReward () {
    while(await getDaily() !== 'OK') await waitMs(1000)
    console.log('Задание выполнено')
    return true
  }
  return autoDailyReward()
}

async function wcoinTasks() {
  await wcoinAutoDaily()
  await wCoinStaking()
  return true
}

function bullRunAutoPlay() {
  const balance = document.querySelector('#balance')
  const profitHour = document.querySelector('.card_hour')
  dbg('Баланс:', balance?.innerText, 'Прибыль в час:', profitHour?.innerText)
  claim() 
  dbg('Забираем дневную награду:', dailyClaim ? true : false)
  dailyClaim()
  const notActivatedBoosts = document.querySelectorAll('#boost2_list .boost:not(.active)')
  if (notActivatedBoosts.length) {
    dbg('Бустов в час не активировано:', notActivatedBoosts.length, '- пробуем активировать!')
    boost2()  
  }
  const cardsToBuy = document.querySelectorAll('.card button:not(.disabled):not(.star)')
  dbg('Карты для автопокупки:', cardsToBuy.length)
  cardsToBuy.forEach(card => {
    const cardInfo = card.parentNode.innerText
    if (!card.onclick) err('Невозможно купить карту!')

    if (cardInfo) {
      let [ name, , , profit, level, ...cost ] = cardInfo.split('\n').map(a => a.trim()).filter(a => a !== '')
      profit = parseFloat(profit)
      cost = parseInt(cost[cost.length-1].replace(/[^0-9.]/g, ''), 10)
      const payBackHours = Math.floor(cost / profit)
      const maxPayBackHours = 1000
      if (payBackHours > maxPayBackHours) {
        dbg(`Карта ${name} слишком дорогая: ${cost} / ${profit}. Часов для возврата: ${payBackHours}. Пропускаем `)
        return
      }
      dbg(`Закупаем карту ${name} Уровень: ${level} Цена: ${cost} Профит: ${profit} Часов для возврата: ${payBackHours}/${maxPayBackHours}`)
    } else {
      dbg('Закупаем карту. Нет информации!')
    }
     card.onclick()
  })
  return true
}

function playMemefi ({ maxTurboBoosters = 100, turboBoostersTimeout = 10 * 60 * 1000 } = {}) {
  const boostersReady = { "TURBO": true, 'ENERGY': true }
  let turboBoostersTimeoutTriggered = false
  let delay = [ 20, 100 ]
  let videoStarted = false
  let status

  const clickLog = (el, ...text) => { dbg(text); return el.click() }

  if (turboBoostersTimeout) setTimeout(() => turboBoostersTimeoutTriggered = true, turboBoostersTimeout)

  function autoCloseModal() {
    const modals = [ 'img[width="30"]' ]
    for (const modalSelector of modals) {
      const modalElem = findVisibleElement(modalSelector)
      if (modalElem) {
        dbg('Закрываем модальное окно:', modalSelector)
        modalElem.click()
        return true
      }
    }
    return false
  }

  function findConfirmButton(params) {
    return findVisibleElement('.MuiButton-activeButton', params)
  }

  async function pressConfirmButton(params) {
    // const confirmButton = document.querySelectorAll('.css-4q3rnc button')[boosterId]
    const confirmButton = findConfirmButton(params)
    if (confirmButton && !confirmButton.disabled) {
      confirmButton.click()
      await waitMs(2000)
      return true
    }
    return false
  }

  async function enterTasks() {
    dbg('Проверяем задания')
    const taskEnter = document.querySelector('.css-1eld54n')
    if (!taskEnter) return history.back()
    clickLog(taskEnter, 'Входим в задания')
    return 'OK'
  }

  async function checkTasks() {    
    if (await pressConfirmButton({ last: true, checkRealVisible: videoStarted ? false : true })) return dbg('Подтверждаем')

    const taskCompleted = document.querySelector('.css-svicw3')
    if (taskCompleted) {
      dbg('Задание с видео выполнено!')
      videoStarted = false
      return history.back()
    }

    if (videoStarted) return // dbg('Видео уже запущено. Ждём...')

    const startTaskLink = document.querySelector('a[href*=youtu]')
    if (startTaskLink) {
      videoStarted = true
      return clickLog(startTaskLink, 'Запускаем просмотр видео')
    }

    const campaign = document.querySelector('img[src*=campaigns]')
    if (campaign) return clickLog(campaign, 'Запускаем миссию')

    // const taskYoutube = document.querySelector('img[src*=YouTube]')
    return 'OK'
  }

  async function checkBoosters(type = 'TURBO') {
    async function clickBoosterAndConfirm(booster, boosterId) {
      booster.click()
      await waitMs(2000)
      return await pressConfirmButton()
    }

    if (!boostersReady[type]) {
      dbg(`${type}-Бустеры уже закончились`)
      return false
    }

    dbg('Ищем бустеры')
    const enterBoosters = document.querySelector('.css-nny0fi') 
    if (!enterBoosters) {
      dbg('Кнопка бустеров не найдена')
      return false
    }

    enterBoosters.click()
    await waitMs(2000)
    dbg('Проверяем бустеры')
    const tapBot = document.querySelector('.MuiBox-root.css-171onha')
    if (tapBot && tapBot.innerText) {
      const [ minedCoins, rechargeAvailable ] = tapBot.innerText.replace(/[^0-9/\n]/g, '').split('\n')
      if (rechargeAvailable[0] !== '0') {
        const [ coins, maxCoins ] = minedCoins.split('/')
        if (!maxCoins || coins === maxCoins) {
          dbg('Тапбот доступен')
          if (maxCoins) {
            dbg('Забираем монеты:', coins)
            await clickBoosterAndConfirm(tapBot, 2)
          } else {
            dbg('Активируем бота на добычу:', coins)
            await clickBoosterAndConfirm(tapBot, 3)
          }
        }
      }
    }

    const boosters = document.querySelectorAll('button')
    // 0 - Turboboost
    // 1 - Energy refill

    const boosterId = type === 'TURBO' ? 0 : 1
    const booster = boosters[boosterId]
    const boostersNum = getEnergy(booster)
    if (!boostersNum) {
      dbg(`${type}-Бустеры закончились`)
      boostersReady[type] = false
      history.back()
      await waitMs(2000)
      return false
    }

    boostersReady[type] = boostersNum
    dbg(`${type}-Бустер покупаем! Осталось: ${boostersNum}`)
    return await clickBoosterAndConfirm(booster, boosterId)
  }

  async function doPlay() {
    /*
    const lvlCompleted = document.querySelector('.css-4q3rnc button')
    if (lvlCompleted) {
      dbg('Уровень пройден!')
      return lvlCompleted.click()
    }
    */
    // if (autoCloseModal()) return '_CLOSING_MODAL'

    const turboBooster = document.querySelector('img[src="/_MOCKED_ICONS_/turbo-boost.svg"]')
    if (turboBooster) {
      dbg('Активируем турбобустер!')
      turboBooster.click()
      delay = [ 10, 15 ]
      setTimeout(() => {
        const specialElement = document.querySelector('div.sc-braxZu.gmKjLQ');
        if (specialElement && specialElement.style.display === 'block') {
          dbg('Special element detected. Starting fast auto-clicker...')
        }
      }, 1000)
    } else if (await checkBoosters('TURBO')) return

    if (await pressConfirmButton()) {
      return dbg('Уровень пройден!')
    }
    dbg('Тапаем по боссу:', document.querySelector('.css-j7qwjs')?.innerText.replace('\n', ''))
    const bossSelector = document.querySelector('[role=figure]')
    if (bossSelector) {
      dbg(document.querySelector('[role=figure]').innerHTML)
      bossSelector.innerHTML = ''
    }
    status = await makeTaps({ tapSelector: '[role=figure]', 
      energySelector: '.css-m6p37n span',
      timeout: turboBooster ? 12000 : 0,
      delay, 
      taps: [ 500, 5000 ], 
      lowEnergy: 5
    })
    dbg('Статус:', status)
    // const balance = document.querySelector('[class^=index-module_slot_wrap')
    // if (balance) dbg('Баланс:', balance.innerText)
    if (await checkBoosters(status === '_LOW_ENERGY' ? 'ENERGY' : 'TURBO')) return '_TAP_CONTINUE'
    else {
      if (boostersReady['TURBO'] > maxTurboBoosters && !turboBoostersTimeoutTriggered)
        return '_TAP_CONTINUE'

      dbg(`NOT boostersReady['TURBO'] > maxTurboBoosters (${boostersReady['TURBO']} > ${maxTurboBoosters})`, !(boostersReady['TURBO'] > maxTurboBoosters))
      dbg(`turboBoostersTimeoutTriggered:`, turboBoostersTimeoutTriggered)
    }
    return 'OK'
  }
  async function doSpins() {
    // if (autoCloseModal()) return '_CLOSING_MODAL'
    /*
    const blueButtons = document.querySelectorAll('button.css-xfmca0')
    if (blueButtons?.length) {
      const spinEnterButton = Array.from(blueButtons).find(blueButton => !blueButton.innerText)
      if (spinEnterButton) {
        dbg('Запускаем спины')
        return spinEnterButton.click()
      }  
    }
    */
    const spinEnterButton = document.querySelector('button.css-xfmca0')
    if (spinEnterButton) {
      dbg('Запускаем спины')
      return spinEnterButton.click()
    }

    dbg('Крутим спины')
    // const energySelector = document.querySelectorAll('.MuiTypography-bodyLittleExtraBold')[1]
    const energySelector = document.querySelectorAll('.MuiTypography-root')[1]
    status = await makeTaps({ 
        tapSelector: '.css-58bkmv', 
        energySelector, 
        lowEnergy: 1, 
        // delay: [ 10, 20 ],
        delay: [ 150, 200 ],
        longTap: true,
        taps: [ 1, 1 ],
        // taps: [ 500, 5000 ],
        // minTaps: 500, maxTaps: 5000, 
        timeout: getRandomInRange(2, 15) * 60 * 1000
    })
    dbg('Spins done:', status)
    return 'OK'
  }
  async function doTasks() {
    let newTasks = false
    for (let tries = 1; tries <= 3; tries++) {
      if (await enterTasks() === 'OK') {
        newTasks = true
        break
      }
      await waitMs(2000)
    }
    if (newTasks) {
      while(await checkTasks() !== 'OK') await waitMs(2000)
    } else {
      wrn('Нет новых заданий')
    }
    return true
  }
  async function autoPlay () {
		while(await doPlay() !== 'OK') await waitMs(2000)
    while(await doSpins() !== 'OK') await waitMs(2000)
    // if (status === '_LOW_ENERGY') {
    //   await doTasks()
    // }
		dbg('Задание выполнено')
    return true
	}
	return autoPlay()
}

function patchCode(funcName, patch) {
  let ts = funcName.toString()
  let zs = ''
  if (patch) {
    zs = patch.toString()
    zs = zs.slice(zs.indexOf("{") + 1, zs.lastIndexOf("}"))
  }
  ts = ts.slice(ts.indexOf("{") + 1, ts.lastIndexOf("}")).replaceAll('console.log', 'dbg').replaceAll(', color: green')

  return new Function(ts + "\n" + zs);
}

bybitMineSweeperGame = patchCode(bybitMineSweeperGame, () => {
  const navBar = document.querySelector('.navbar')
  if (!navBar) throw new Error('Игра не обнаружена!')
  const getScore = () => document.querySelector('[class^=_score_] .title').innerText
  const showScore = () => dbg('Счёт:', score)
  let score = 0
  setInterval(() => {
    const newScore = getScore()
    if (score !== newScore) {
      score = newScore
      showScore()
    }
    const restartButton = document.querySelector('[class^=_gameEnd_] button')
    if (restartButton) {
      dbg('Clicking restart button...')
      restartButton.click()
    }
  }, 20000)
})
boomAutoInvest = patchCode(boomAutoInvest)

function injectCode() {
  // const exceptions = [ 'web.telegram.org', 'mc.yandex.ru', 'google', 'cloudflare' ]
  const exceptions = [ 'web.telegram.org', 'mc.yandex.ru', 'google', 'cloudflare' ]
  const url = location.href
  if (!url.startsWith('http') && url !== 'about:blank') return
  const exception = exceptions.find(exception => location.hostname.includes(exception))
  if (exception) {
    if (exception === 'web.telegram.org') window.gBot = { tgAutoSubScribe }
    return
  }
  if (url === 'about:blank') {
    autoCloseBlankPage(1000)
    return autoCloseAdsIframe()
  }

  window.gBot = {
    togglePause,
    makeTaps,
    isElementVisible,
    findByText,
    findVisibleElement,
    // bybitMineSweeperGame,
    blumAutoPlay,
    // boomAutoInvest,
    bullRunAutoPlay,
    bumsAutoPlay,
    dropeeAutoPlay,
    icebergAutoAds,
    pawsTask,
    // claytonAutoPlay,
    // goatsAutoPlay,
    // xempireAutoBuy,
    wcoinTasks,
    zavodAutoPlay
    // playMemefi
  }
  window.waitMs = waitMs
  window.dbg = dbg
  window.err = err
  dbg('Script injected:', location.href.slice(0, 50))  
}
injectCode()


