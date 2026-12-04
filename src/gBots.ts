
// page.on('framenavigated', async f => { dbg(`frame is navigated... URL: "${f.url()}"`); dbg(await f.title()) })
// page.on('framedetached', async f =>{ dbg(`frame is detached... URL: "${f.url()}"`); dbg(await f.title()) })
// page.on('frameattached', async f => { dbg(`frame is attached... URL: "${f.url()}"`); dbg(await f.title()) })

import { DEV } from "./DEV.js"
import { IGBots } from "./interfaces.js"
import { getRandomInRange } from "./utils.js"

export const gBots: IGBots = {

  'Dogiators': {
    optional: true,
    tgTitle: 'Dogiators',
    tgLink: '#@Dogiators_bot',
    tgALink: '#6735350743', // K Bug
    tgRefLink: 'https://t.me/Dogiators_bot/game?startapp=DZCKgVL4c1sVGVfw',

    // startElem: '#dogContainer',
    balanceElem: '[src*=token] + div',

    /*
    closeModal: [ '[role=dialog] :has(.SettingsWidget) div :has(>svg circle)' ],
    claimButton: [ [ '::-p-text(Take)', { maxTries: 3} ] ],
    tasks: [
      {
        taskEnter: [ 
          [ '[role=dialog] div :has(>svg circle)', { last: true } ], 
          [ '[href="/quests"]', { required: true } ], 
          [ '::-p-text(Daily reward)', { required: true} ] 
        ],
        claimButton: '::-p-text(Claim)', // Daily reward already claimed
      }
    ]
    */
  },

  'TonFarm': {
    optional: true,
    tgTitle: 'Ton Farm',
    tgLink: '#@TonFarmOfficial_bot',
    tgRefLink: 'https://t.me/TonFarmOfficial_bot/app?startapp=516013992',

    balanceElem: '.profile-card .flex'
  },

  '1win': {
    optional: true,
    tgTitle: '1win Token',
    tgLink: '#@token1win_bot',
    tgRefLink: 'https://t.me/token1win_bot/start?startapp=refId516013992',

    closeModal: [ '[class^=_onboarding] button' ],
    claimButton: [ '[class^=_contentBlock_] button' ]
  },

  'Roko': {
    optional: true,
    tgTitle: 'Roko',
    tgLink: '#@TheRokoBot',
    tgALink: '#7688432511',
    tgRefLink: 'https://t.me/TheRokoBot?start=ksOZtezj',
    // tgRefLink: 'https://t.me/TheRokoBot/start?startapp=ksOZtezj',
    startElem: 'button',
    balanceElem: '#content span.text-xs',
    claimButton: [ [ 'button', { last: false, claimAfterTimeout: 5000, claimDone: '[src*=egg]' } ] ]
  },

  'YBot': {
    optional: true,
    tgTitle: 'Y bot',
    tgLink: '#@y_nation_bot',
    tgALink: '#7072683438', // K Bug
    tgRefLink: 'https://t.me/y_nation_bot/start?startapp=EWB38M', // K bug 

    startElem: '.app-container',
    startDelay: 30000,
    closeModal: '[class*=_dailyRewardsButton] button',
    balanceElem: 'div :has(>[src*=logo]) div',
    claimButton: [ [ 'button[class*="!font-bold"]', { last: true} ] ] // document.querySelectorAll('button')[1].click()    
  },

  'Yumify': {
    optional: true,
    tgTitle: 'Yumify',
    tgLink: '#@Yumify_Bot',
    // tgALink: '#6762912418',
    tgRefLink: 'https://t.me/Yumify_Bot?start=704143441',
    // tgRefLink: 'https://t.me/Yumify_Bot/start?startapp=704143441',

    balanceElem: 'app-player-balance',
    claimButton: [ 'ui-button button' ]
  },

  'Nobby': {
    optional: true,
    tgTitle: 'Nobby Game',
    tgSelector: '::-p-text(Nobby Game)',
    tgLink: '#@NobbyGame_bot',
    tgStartButtons: [ 'Play!' ],

    startElem: '#portal',
    startDelay: 5000,
    closeModal: [ '[class^=_skipTutorial_]' ],
    claimButton: '::-p-text(Claim)',
  },

  'Hot': {
    optional: true,
    tgTitle: 'HOT Wallet',
    tgLink: '#@herewalletbot',
    tgRefLink: 'https://t.me/herewalletbot/app?startapp=13949518',
    
    startElem: '[src*=images]',
    claimButton: [ 
      [ '[style*=Hot-Progress][style*="calc(100%)"]', { required: true } ], 
      'button' 
    ]
  },

  'Hrum': {
    optional: true,
    tgTitle: 'Hrum',
    tgLink: '#@hrummebot',
    tgRefLink: 't.me/hrummebot/game?startapp=ref516013992',

    balanceElem: '.tokens',
    claimButton: [ [ '.buttonOpen', { required: true } ], '.van-popup__close-icon--top-right' ],
    tasks: [
      {
        taskEnter: [ '[role=tablist] .van-icon-list-switch', [ '.dailyReward:not(.grayscale)', { required: true } ] ],
        claimButton: '.van-button'
      }
    ]
  },

  /*
  'Memefi': {
    tgTitle: 'MemeFi Coin',
    tgSelector: '::-p-text(MemeFi Coin)',
    tgLink: '#@memefi_coin_bot',
    tgStartTries: 1,
    // startElem: '.MuiBox-root',
    // tgALink: '#6619665157',
    startElem: 'img[width="30"]',
    closePopup: 'img[width="30"]',
    closeModal: [ 'img[width="30"]', '::-p-text(Продолжить игру)', '::-p-text(Continue playing)', '.css-1ru9rcs' ],
      // '.MuiButton-activeButton', '.css-73lj20', '.css-1ru9rcs' ],
    actionsDelay: 2000,
    // closeModal: '.css-1ru9rcs',
    evaluate: async () => await gBot.playMemefi(),
    evaluateTimeout: 20 * 60 * 1000
  },
  */

  'Baboon': {
    optional: true,
    tgTitle: 'Baboon',
    tgLink: '#@TheBaboon_Bot',
  },

  'Boom': {
    optional: true,
    tgTitle: '$BOOM: Crypto Rewards',
    tgSelector: '::-p-text($BOOM: Crypto Rewards)',
    tgLink: '#@boom',
    startElem: '#app',
    claimButton: '[class^=DyNAzRYSF]',
    // evaluate: async () => { dbg('Запускаем автоинвестирование'); return await Promise.any([gBot.boomAutoInvest(), waitMs(5 * 60 * 1000)]) },
    // evaluateTimeout: 5 * 60 * 1000
  },

  'Bums': {
    optional: true,
    tgTitle: 'Bums',
    tgLink: '#@bums',
    tgALink: '#7163842472', // Temp, K BUG
    tgRefLink: 'https://t.me/bums/app?startapp=ref_A4nckjC7',
    startElem: '.avatar',
    balanceElem: '.balance-value',
    claimButton: [ 
      [ '[role=dialog] button', { last: true } ], 
      [ '::-p-text(FREE CLAIM)', { last: true, maxTries: 3 } ] 
    ],
    
    // claimDone: '.button-1 button.count-down',
      /*
    tasks: [
      {
        taskEnter: [ 'img[src*=back]', 
          [ '[src*=diamond]', { required: true } ]
        ],
        claimButton: [ [ '.marsonry-content :not(.btn-lock) button', { last: false } ] ], // '.list :nth-child(1).item .button-1 button' ],
        closeTask: '.head > img'
      },
      {
        taskEnter: [ 'img[src*=tasks]', '.vant-btn' ],
        waitFor: '::-p-text(Daily Rewards)',
        claimButton: [ '.dailyStatus0', '.bigDay0' ] // Daily reward already claimed
        // claimDone: '::-p-text(Daily reward already claimed)'
      }
    ],
      */
    // evaluate: async () => { dbg('Запускаем автопокупку'); return await gBot.bumsAutoPlay() }
  },

  /*
  'ByBit': {
    tgTitle: 'Bybit Coinsweeper',
    tgSelector: '::-p-text(Bybit Coinsweeper)',
    tgLink: '#@BybitCoinsweeper_Bot',
    tgALink: '#7326908190',
    // claimButton: '[class*=_playButton_]',
    claimButton: '.primary-btn',
    screenShot: 'preGame.png',
    evaluate: async () => { dbg('Запускаем игру...'); gBot.bybitMineSweeperGame(); dbg('Играем 5 минут...'); return await waitMs(5 * 60 * 1000) }
  },
  */

  'Blum': {
    optional: true,
    tgTitle: 'Blum',
    tgLink: '#@BlumCryptoBot',
    startElem: '#__blum',
    balanceElem: '.pages-wallet-asset:nth-child(2) .balance',
    minerElem: '.pages-wallet-asset-farming-slot',
    closeModal: [ '[href="/"]:not(.is-active)', '.banner button.is-large' ],
    claimButton: '.is-state-claim',
    // claimDone: '.kit-fixed-wrapper .kit-button.is-active',
    // evaluate: async () => gBot.blumAutoPlay()
  },

  'Bull Run': {
    optional: true,
    tgTitle: 'Bull Run - Mine Bull',
    tgSelector: '::-p-text(Bull Run - Mine Bull)',
    tgLink: '#@BullApp_bot',
    tgStartButtonsRole: 'link',
    tgStartButtons: [ 'Mine' ],
    balanceElem: '#balance',
    startDelay: 5000,
    // claimButton: '#claim',
    evaluate: async () => gBot.bullRunAutoPlay(),
    evaluateTimeout: 10000
  },

  'CityHolder': {
    optional: true,
    tgTitle: 'CITY Holder Game',
    tgSelector: '::-p-text(CITY Holder Game)',
    tgLink: '#@cityholder',
    tgALink: '#6307196365', // Temp, K Bug
    tgRefLink: 'https://t.me/cityholder/game?startapp=516013992',
    // startElem: '[class^=_coin_]',
    balanceElem: '[class^=_info_] :has([src*=coin])',
    closeModal: '[class^=_closeButton_]',
    claimButton: [ [ 'button', { last: true, maxTries: 3 } ] ]
  },
  
  'ZAVOD': {
    tgTitle: 'ZAVOD Wallet',
    tgSelector: '::-p-text(ZAVOD)',
    tgLink: '#@Mdaowalletbot',
    // tgALink: '#7477534512',
    tgStartButtons: [ 'Играть', 'Создать детали', 'Начать производство', 'ZAVOD', 'Play' ],
    minerElem: '[alignitems="flex-start"]',
    balanceElem: '[alignitems="flex-end"]',    
    // balanceElem: '[alignitems="flex-end"]',
    actionsDelay: 5000,
    removeElems: [ '.tads' ],
    tasks: [
      {
        taskEnter: [ ['#ModalWrapperComponent [bgcolor*="linear"]', { required: true } ] ],
        claimButton: [ [ '[bgcolor*="linear"]', { maxTries: 3 } ] ]
      },
      {
        taskEnter: [],
        claimButton: [ 
          [ '[bgcolor*="linear"]', { 
            required: true, claimDone: '[bgcolor*="linear"] svg > g'
          }],
          [ '[bgcolor*="linear"]', {
            // '[alt="Watch Promo"]', {
            last: true, claimNotVisible: true, maxTries: 3, claimAfterTimeout: 20000,
            removeElems: [ '[class^="tads"]' ]
          }],
          // [ 'div.sc-dstKZu.sc-lnsxGb.grXdHv.jXSgdX > div > div', { 
          //  last: true, claimAfterTimeout: 2000
          // }],
          /*
          [ '[bgcolor="#FF4F00"]', {
            claimAfterTimeout: 30000
            // claimDone: '[src*=ads_header]',
            // claimDoneWait: 30000
          }],
          */
           '[bgcolor="#4E4E8F"]' ,
           '#ModalWrapperComponent [bgcolor*="linear"]'
        ],
      },

      // Change team
      {
        taskEnter: [
          [ 'svg:has(g[clip-path="url(#clip0_6535_31419)"]) + div', { required: true } ],
          'svg:has(g[clip-path="url(#clip0_3714_18304)"]) + div'
        ],
        taskChangeTeam: {
          // wantTeamName: 'CLUB 50+',
          // wantTeamName: 'Муравейник',
          teamNameElem: '[gap="5px"] > [color="light"]',
          inTeam: 'svg:has(g[clip-path="url(#clip0_3788_23088)"]) + div',
          enterTeam: [ 
            [ 'svg:has([d^="M24.061"]) + div', { required: true, maxTries: 1, claimTimeout: 2000 } ],
            [ 'input#name', { inputType: 'text' } ],
            [ '[width="100%"][gap="5px"] > div', { required: true, maxTries: 1 } ],
            '[bgcolor*="linear"]'
          ],
          leaveTeam: [ 
            [ 'svg:has(g[clip-path="url(#clip0_3788_23088)"]) + div', { maxTries: 3, claimNotVisible: true } ],
            [ '[bgcolor="transparent"] [color=light]', { required: true, maxTries: 1 } ]
          ]
        },
        claimButton: [

        ],
        closeTask: [ 'back', 'back' ]
      },

      // Upgrade main claim
      {
        taskEnter: [ 
          [ 'div[gap="10px"]:has(svg > path[d^="M8.01108"])' , { required: true } ],
        ],
        claimButton: [
          [ 'div[p="0"]:has(svg > path[d^="M8.01108"])' , { required: true, claimTimeout: 2000 } ],
          '#ModalWrapperComponent [bgcolor="#4E4E8F"]'
        ]
      },

      // League Completed Reward
      {
        taskEnter: [
          [ 'div[gap="8px"]:has(svg > path[d^="M17.6429"])' , { required: true } ],
        ],
        claimButton: [
          [ '[src*="league_completed"]' , { required: true, maxTries: 1, claimTimeout: 2000 } ],
          [ '[bgcolor*="linear"]', { required: true } ],
          '#ModalWrapperComponent [bgcolor="#4E4E8F"]'
        ]
      },
    ],
    evaluate: async () => await gBot.zavodAutoPlay(),
    // screenShot: 'afterEval'

    //claimDone: async (parent: puppeteer.Page | puppeteer.Frame, claimButtonSelector: string) => {
    //  dbg('Проверяем claim-кнопку на заводе:', claimButtonSelector)
    //  return await parent.$eval(claimButtonSelector, claimButton => {
    //     console.log(claimButton)
    //    return !claimButton.getAttribute('bgcolor')!.includes('FF')
    //  })
    // }
  },

  'DOGS': {
    optional: true,
    tgTitle: 'Dogs',
    tgLink: '#@dogshouse_bot',
    startElem: '[class^=_doggy_]',
    claimButton: [ '[class^=_cell][class*=_current_]', '[class^=_root_]' ] // '[class^=_root_]' ]
  },
  
  /*
  'X-Empire': {
    tgTitle: 'X Empire',
    tgSelector: '::-p-text(X Empire)',
    tgLink: '#@empirebot',
    closePopup: '.van-popup__close-icon',
    startElem: '.tapContainer',
    // actionsDelay: 5000, 
    claimButton: '.van-button--warning',
    evaluate: async () => {
      return await gBot.xempireAutoBuy({ tapSelector: '.CoinButton--content', energySelector: '[class^=Energy]' })
    }
  },
  */
  
  'Time Farm': {
    optional: true,
    tgTitle: 'Time Farm',
    tgSelector: '::-p-text(Time Farm)',
    tgLink: '#@TimeFarmCryptoBot',
    // tgRefLink: 'https://t.me/TimeFarmCryptoBot?start=qKxFS67YPp62jtUO',
    // tgRefLink: 'https://t.me/TimeFarmCryptoBot/start?startapp=qKxFS67YPp62jtUO',
    // startElem: '.watch',
    startElem: '.app-container',
    balanceElem: '.odometer:not(.numbers)',
    closeModal: '.button-component.common.btn',
    // claimButton: [ [ '.farming-button-block', { claimDone: '.farming-button-block .progress' } ] ]
  },
  

  'Iceberg': {
    optional: true,
    tgTitle: 'Iceberg',
    tgLink: '#@IcebergAppBot',
    tgSelector: '::-p-text(Iceberg)',
    tgRefLink: 'https://t.me/IcebergAppBot/IcebergPlay?startapp=referral_516013992',
    balanceElem: '.chakra-text.css-2iljf0',
    closeModal: [ '[aria-label=Close]' ],
    claimButton: [ [ '.chakra-button', { claimTimeout: 1000, claimAfterTimeout: 5000 } ] ],
    // evaluate: () => gBot.icebergAutoAds(),
    // evaluateTimeout: 30 * 60 * 1000
  },
  
  'White YesCoin': {
    optional: true,
    tgTitle: 'Yescoin',
    tgLink: '#@realyescoinbot',
    tgSelector: 'a[href="#7002625628"]',
    // startElem: '[src*="robot"]'
    startElem: '[alt^=tap]',
    balanceElem: '.icon-yescoin + span',
    claimButton: '::-p-text(Thank you)',
    // claimButton: '.CoinButton--content'
    /*
    tasks: [
      {
        taskEnter: [ '.Tab--container', '::-p-text(Daily)' ],
        waitFor: '::-p-text(Daily Reward Day)',
        claimButton: '::-p-text(Daily Reward Day)', // Daily reward already claimed
        claimDone: '::-p-text(Daily reward already claimed)'
      }
    ],
    */
    evaluate: async () => await gBot.makeTaps({ tapSelector: '[alt^=tap]', taps: [ 10, 50 ], energySelector: '.content-center .text-white' })
  },

  'TrumpFarm': {
    optional: true,
    tgTitle: 'Trump Farm',
    tgLink: '#@TrumpFarmBot',
    tgRefLink: 't.me/TrumpFarmBot/app?startapp=dca4701d-2c11-4b3e-a9be-fde82d610dea',
    startElem: '.toast-wrapper',

    closeModal: [ '.toast-wrapper + [class^=css] button' ]
  },

  'Boinker': {
    optional: true,
    tgTitle: 'Boinkers',
    tgLink: '#@boinker_bot',
    tgRefLink: 'https://t.me/boinker_bot/boinkapp?startapp=boink516013992',

    startElem: '[src*=spin]',
    tasks: [
      {
        taskEnter: [ [ 'a[aria-selected=false] [src*=spin]', { required: false } ] ],
        claimButton: [ '.spin-container button' ]
      }
    ]
  },

  'Wagmi': {
    optional: true,
    tgTitle: 'WAGMI HUB',
    tgLink: '#@WAGMIHUB_BOT',

    startElem: '[class^=sc]',
    startDelay: 30000,
    balanceElem: 'img[width="28px"] + p',
    claimButton: [ [ '::-p-text(Claim)', { last: true } ] ],
  },

  'MarsGO': {
    optional: true,
    tgTitle: 'MarsGO',
    tgLink: '#@marsgo_bot',

    // startElem: '[id^=block]',
    balanceElem: '[style*="weight: 800"]',
    closeModal: [ '.fixed .cursor-pointer' ],

    claimButton: [ '::-p-text(Claim)', '::-p-text(Start farming)' ]
  },

  'Llamaville': {
    optional: true,
    tgTitle: 'Llamaville',
    tgLink: '#@llamaville_bot',
    tgALink: '#6553420812', // K Bug
    tgRefLink: 'https://t.me/llamaville_bot/llamavile?startapp=d5439d408006821aea',
    startElem: '[class^=css]',
    // startDelay: 30000,
    closeModal: [ '[color=onAccent]' ],
    balanceElem: 'svg + [color=neutral_100]',
    claimButton: [ [ '[color=onSuccess]', { maxTries: 3, last: true } ] ]
  },

  'TapCoins': {
    optional: true,
    tgTitle: 'TapCoinsBot',
    tgLink: '#@TapCoinsBot',
    tgALink: '#6632923948', // K Bug
    tgRefLink: 'https://t.me/TapCoinsBot/app?startapp=ref_4zSPDK',

    closeModal: [ 'svg > use' ],
    balanceElem: '.total__value',

    tasks: [
      {
        taskEnter: [ '::-p-text(AIRDROP)' ],
        claimButton: '::-p-text(CLAIM)'
      }
    ]
  },

  'CatsDogs': {
    optional: true,
    tgTitle: 'Cats&Dogs',
    tgLink: '#@catsdogs_game_bot',

    balanceElem: '.text-4xl',
    tasks: [
      {
        taskEnter: [ '.dot-tp-corner' ],
        claimButton: [ [ 'button::-p-text(Claim)', { maxTries: 3, last: false, claimDone: '::-p-text(Next in)' } ] ]
      }
    ]
  },

  'Dormint': {
    optional: true,
    tgTitle: 'Dormint',
    tgLink: '#@dormint_bot',

    balanceElem: '[class^=_userBalance]',
    claimButton: [ '::-p-text(Claim)', '::-p-text(Start)' ] 
  },

  'Dropee': {
    optional: true,
    tgTitle: 'Dropee',
    tgLink: '#@DropeeBot',

    // BUG: Please update telegram
    balanceElem: '#coins-wrapper',
    claimButton: [ '::-p-text(Claim)' ], // , '.top-6.right-6' ],

    /*
    tasks: [
      {
        taskEnter: [ [ '::-p-text(Quests)', { required: true } ] ],
        claimButton: [ 
          [ '::-p-text(Watch Ads)', { maxTries: 3, required: true }],
          [ 'button', { maxTries: 3, claimDone: '::-p-text(COME BACK TOMORROW)', required: true } ],
          // [ '::-p-text(Watch ad)', { maxTries: 3, claimDone: '::-p-text(COME BACK TOMORROW)', required: true } ],
          // [ '::-p-text(CLAIM)', { maxTries: 3 } ],
          [ '[src*=glasses]', { maxTries: 3 } ],
        ]
      }
    ],
    */
    evaluate: async (_el: Element, evaluateArgs: Object) => await gBot.dropeeAutoPlay(evaluateArgs),
    evaluateTimeout: 10 * 60 * 1000,
    evaluateArgs: { DEV }
    // screenShot: 'afterEval'
  },

  'Agent 301': {
    optional: true,
    tgTitle: 'Agent 301',
    tgLink: '#@Agent301Bot',

    balanceElem: 'img[src*=logo] + div',
    claimButton: '::-p-text(Continue)'
  },

  'Blue': {
    optional: true,
    tgTitle: 'Blue',
    tgLink: '#@bluefarming_bot',
    // tgALink: '#6720094724', // K Bug
    // tgRefLink: 'https://t.me/bluefarming_bot/play?startapp=6444ac82',

    balanceElem: '[class^=_balanceHolder]',
    closeModal: [ '.white-box .blue-box' ],
    claimButton: [ [ '[class^=_claimButton]', { claimAfterTimeout: 500, claimDone: '#claim' } ] ]
  },

  'Cats': {
    optional: true,
    tgTitle: 'Cats',
    tgLink: '#@catsgang_bot',
    tgALink: '#7321225531',
    tgRefLink: 'https://t.me/catsgang_bot/join?startapp=aAiVDnKHNXeMpqoaShT7o',

    balanceElem: '[style*=total-cats]',
    claimButton: '::-p-text(Claim)'
  },

  'TVerse': {
    optional: true,
    tgTitle: 'Tiny Verse',
    tgLink: '#@tverse',
    // tgALink: '#7631205793', // Temp, K bug
    // tgRefLink: 'https://t.me/TVerse?startapp=galaxy-0004c895400003f7717200025d4d5b',

    claimButton: [ [ 'svg + span', { last: true, claimTimeout: 20000, claimNotVisible: true, claimDone: '::-p-text(0%)' } ] ]
  },

  'FomoHash': {
    optional: true,
    tgTitle: '#fomo_hash',
    tgLink: '#@fomohash_bot',

    tgRefLink: 'https://t.me/fomohash_bot/app?startapp=ref_LAIDOCYP',
    closeModal: '.closeicon',
    claimButton: '::-p-text(START_SOLO_MINE)',
    tasks: [
      {
        taskEnter: [ [ '::-p-text(FREE_ENERGY_BOX)', { required: true } ], [ '::-p-text(FREE)', { required: true } ] ],
        claimButton: '::-p-text(claim)'
      }
    ]
  },

  'Zoo': {
    optional: true,
    tgTitle: 'Zoo',
    tgLink: '#@zoo_story_bot',
    tgStartTries: 5,
    tgRefLink: 't.me/zoo_story_bot/game?startapp=ref7056692683',

    badText: [ 'days left for mining', 'End of mining in' ],
    
    // balanceElem: '.metric.token',
    balanceElem: '.zTextShadow2white',
    /*
    minerElem: '.metric.coin',
    closeModal: [ '[class*=close]' ],
    // claimButton: [ [ '.pointChest', { required: true } ], '[class*=close]' ],
    claimButton: [ [ 'img[src*=chest]', { required: true, maxTries: 3, claimNotVisible: true } ], '[class*=close]' ],
    // Chest
    // document.querySelector('.pointChest').click()
    // document.querySelector('[class*=close]').click()

    // Feed
    // document.querySelector('.panelRed').click()
    // document.querySelector('.panelRed button').click()
    tasks: [
      {
        taskEnter: [ 
          [ '.flyBtn:has(.van-badge--dot) [style*=icon_quiz]', { required: true } ],
          [ '.van-button--success', { required: true, last: true } ] 
        ],
        claimButton: [ 
          [ 
            `.option:nth-child(${getRandomInRange(1, 5)})`, 
            // '.option:visible',
            // '.option',
            // { last: true, claimDone: '.van-button--warning' } 
            { last: true, maxTries: 3 } 
          ],
          [ '.van-button--success', { last: true, maxTries: 3 } ] 
        ],
        closeTask: '[class*=close]',
      },
      {
        taskEnter: [ '.panelRed' ],
        claimButton: [ [ '.panelRed button', { last: true } ]],
        // closeTask: '[class*=close]'
      },

      
      {
        taskEnter: [ '[style*=icon_task]', 
          [ '.dailyReward.clicked:not(.grayscale)', { required: true } ]
        ],
        claimButton: '.dailyRewardPopupBottomClaim button'
      },
      {
        taskEnter: [ '[style*=icon_task]', [ '.van-cell--clickable:has([src*=riddle])', { required: true } ] ],
        taskAnswer: [ '[type=text]', 'riddle' ],
        claimButton: '.van-button--round',
        closeTask: '.popup [class*=close]'
      },
      {
        taskEnter: [ '[style*=icon_task]', [ '.van-cell--clickable:has([src*=rebus])', { required: true } ] ],
        taskAnswer: [ '[type=text]', 'rebus' ],
        claimButton: '.van-button--round',
        closeTask: '.popup [class*=close]'
      },
      {
        taskEnter: [ 
          [ '.popup [class*=close]', { last: true } ],
          [ '.van-badge__wrapper:has(.van-badge--dot) [style*=icon_boost]', { required: true } ],
        ],
        claimButton: [ 
          [ '.van-cell--center:nth-child(3) .van-button__text:has(.coin25)', { maxTries: 1 } ] 
        ],
      },
    ]
      */
  },

  'PAWS': {
    optional: true,
    tgTitle: 'PAWS',
    tgLink: '#@PAWSOG_bot',
    tgRefLink: 'https://t.me/PAWSOG_bot/PAWS?startapp=KARRCsml',
    balanceElem: '.user-balance-wrap',
    enterBots: false,
    tasks: [
         
      {
        taskEnter: [ '::-p-text(Earn)' ],
        // taskDone: [ '.empty-list' ]
        // waitFor: '.invite-item',
        // removeTasks: [ 'canvas' ],
        // taskEnter: [ '::-p-text(Leaders)', '::-p-text(Home)', '::-p-text(Leaders)', '.nav-bar-con :nth-child(3)', '::-p-text(Earn)' ],
        claimButton: [ 
          [ '.start-btn:not(.disabled)', { claimAfterTimeout: 3500, required: true } ], 
          // [ '.choose-browser-con .icon-con', { maxTries: 1} ] 
        ],
        closeTask: '::-p-text(In-game)'
      },
      /*
      {
        taskEnter: [ '::-p-text(In-game)' ],
        // taskEnter: [ '::-p-text(Leaders)', '::-p-text(Home)', '::-p-text(Leaders)', '.nav-bar-con :nth-child(3)', '::-p-text(Earn)' ],
        claimButton: [ '.start-btn:not(.disabled)', '.choose-browser-con .icon-con' ],
        closeTask: '::-p-text(Partners)'
      },
      */
      {
        taskEnter: [ '::-p-text(Partners)' ],
        // taskEnter: [ '::-p-text(Leaders)', '::-p-text(Home)', '::-p-text(Leaders)', '.nav-bar-con :nth-child(3)', '::-p-text(Earn)' ],
        claimButton: [ [ '.start-btn:not(.disabled)', { last: false } ] ],
      },
      /*
      {
        taskEnter: [ '::-p-text(PAWSMAS)', '.angry-quest .icon-con' ],
        claimButton: [ '.start-btn:not(.disabled)' ]
      },
      */
    ],
    // evaluate: async () => await gBot.pawsTask()
  },

  'Buzzit': {
    optional: true,
    tgTitle: 'Buzzit.TON',
    tgLink: '#@buzzit1_bot',
    tgRefLink: 'https://t.me/buzzit1_bot/buzzit?startapp=516013992',
    startElem: '[class^=tgui]',
    closeModal: [ '[class^=_FalseModal_] > button' ],
    tasks: [
      {
        taskEnter: [ '::-p-text(Payout)', '::-p-text(Will Nigeria)' ],
        claimButton: [ [ '[class^=_Footer] button', { last: false } ] ],
        closeTask: '[class^=_after_] svg',
      },
      /*
      {
        taskEnter: [ '::-p-text(Will alt season)' ],
        claimButton: [ [ '[class^=_Footer] button', { last: false } ] ],
        closeTask: '[class^=_after_] svg',
      },
      {
        taskEnter: [ '::-p-text(Will Kanye West)' ],
        claimButton: [ [ '[class^=_Footer] button', { last: false } ] ],
        closeTask: '[class^=_after_] svg',
      },
      {
        taskEnter: [ '::-p-text(Will CoinMarketCap)' ],
        claimButton: [ [ '[class^=_Footer] button', { last: true } ] ],
        closeTask: '[class^=_after_] svg',
      }
      */
    ]
  },

  'DUDE': {
    optional: true,
    tgTitle: 'DUDE',
    tgLink: '#@DUDECommunityBot',

    closeModal: [ '[src*=dude]' ],
    claimButton: [ '[id=claim-streak]' ]
  },

  'BFDCoin': {
    optional: true,
    tgTitle: 'BFDCoin',
    tgLink: '#@BFDCoin_bot',
    tgSelector: '::-p-text(BFDCoin)',
    closePopup: '::-p-text(START PLAYING)'
  },
  

  'TapSwap': {
    optional: true,
    tgTitle: 'TapSwap',
    tgLink: [ '#@tapswap_mirror_1_bot', '#@tapswap_mirror_2_bot', '#@tapswap_bot' ],
    tgSelector: '::-p-text(TapSwap)',
    startElem: '[class^=_tapContainer]',
    balanceElem: '[class^=_balance_]'
  },

  'Clayton': {
    optional: true,
    tgTitle: 'Clayton Game',
    tgSelector: '::-p-text(Clayton Game)',
    tgLink: '#@claytoncoinbot',
    closePopup: '.okx-close',
    closeModal: [ '.daily-reward-button-primary', '::-p-text(Save balance)' ],
    startElem: '.user-image',
    balanceElem: '.user-stats-detail',
    tasks: [
      {
        taskEnter: [ '::-p-text(Home)', '::-p-text(Show more tasks)' ],
        taskCard: '.item-task',
        removeElems: [ '[src*=donate]' ],
        claimButton: [ '::-p-text(Go!)', '::-p-text(Claim!)' ]
      }
    ],
    evaluate: async () => await gBot.claytonAutoPlay(),
    evaluateTimeout: 15 * 60 * 1000
    // claimButton: '.farm-wrapper button',
    // claimDone: (document: Document | HTMLElement) => document.querySelector('button .progress-bar')
    // claimDone: 'button .progress-bar'
  },
  
  'Goats': {
    optional: true,
    tgTitle: 'GOATS',
    tgLink: '#@realgoats_bot',
    tgALink: '#7466055776',
    startElem: '[class^=tgui]',
    // closeModal: [ 'button[style*=chakra]', 'wait-5', '::-p-text(Continue)' ],
    // claimButton: 'button',
    claimButton: [ [ 'button[style*=chakra]', { noCheckDisabled: true, claimTimeout: 10000 } ], [ '.chakra-icon', { claimTimeout: 500 } ] ],
    // claimButton: [ '.chakra-icon' ],
    /*
    tasks: [
      {
        taskEnter: [ 'button::--p-text(Missions)', 'button[id="tabs-:r1:--tab-2"]', 'button' ],
        waitFor: '::-p-text(Partners)',
        claimButton: [ [ 'button[style*=chakra]', { noCheckDisabled: true, claimTimeout: 10000 } ] ]
      },
      {
        taskEnter: [ '[srcset*=checkin]' ],
        waitFor: '::-p-text(Daily Check-in)',
        claimButton: [ 'button', '[class*=close_]' ]
      },
      {
        taskEnter: [ '[srcset*=cinema]' ],
        waitFor: 'img[src*=cinema]',
        claimButton: [ 'button', '[class*=close_]' ]
      },
    ]
    */
    evaluate: async () => await gBot.goatsAutoPlay()
  },

  'DurovCaps': {
    optional: true,
    tgTitle: 'Caps',
    tgLink: 'DurovCapsBot',
    tgRefLink: 'https://t.me/DurovCapsBot/caps?startapp=516013992',

    balanceElem: 'svg + span',
    tasks: [
      {
        taskEnter: [ '[href="/tasks"]' ],
        claimButton: [ [ '::-p-text(Share Story)', { maxTries: 3 } ] ]          
      },
      {
        taskEnter: [ '[href="/tasks"]' ],
        claimButton: [ [ '::-p-text(Subscribe Channel)', { maxTries: 3 } ] ]          
      },
    ]
  },

  'W-Coin': {
    optional: true,
    tgTitle: 'W-Coin',
    tgSelector: 'a[href="#7125247569"]',
    tgLink: '#@wcoin_tapbot',
    startElem: '[src*=claim-coin]',
    balanceElem: '.balance',
    startDelay: 5000,
    // closeModal: [ 'button::-p-text(OK)'],
    closeModal: [ 'button.MuiButton-colorPrimary', 'back', 'button::-p-text(OK)' ],
    claimButton: 'button::-p-text(Claim)',
    tasks: [
      {
        taskEnter: [ 'button::-p-text(OK)', 'a[href*=wai]' ],
        closePopup: '.carousel-button.next',
        waitFor: '.wai-action-text-timer-claim',
        waitForTimeout: 60000,
        claimButton: '::-p-text(Claim)' // Trade -> disappears
      },

      /*
      {
        taskEnter: [ '.active-task', '::-p-text(Active)', '::-p-text(Play)' ],
        claimButton: '.app-modal-content .app-modal-content-button',
        claimDone: '::-p-text(Follow W-Community)'
        // claimButton: '.claim-box-claim'
      },
      */
      /*
      {
        taskEnter: [ '.active-task', '::-p-text(Active)', '::-p-text(Retweet)' ],
        claimButton: [ ['.app-modal-content .app-modal-content-button', { claimDone: '::-p-text(Follow W-Community)' } ] ]
        // claimButton: '.claim-box-claim'
      },
      {
        taskEnter: [ '.active-task', '::-p-text(Active)', '::-p-text(Join)' ],
        claimButton: [ ['.app-modal-content .app-modal-content-button', { claimDone: '::-p-text(Follow W-Community)' } ] ]
        // claimButton: '.claim-box-claim'
      },
      {
        taskEnter: [ '.active-task', '::-p-text(Active)', '::-p-text(Complete the)' ],
        claimButton: [ ['.app-modal-content .app-modal-content-button', { claimDone: '::-p-text(Follow W-Community)' } ] ]
        // claimButton: '.claim-box-claim'
      },
      {
        taskEnter: [ '.active-task', '::-p-text(Active)', '::-p-text(Check)' ],
        claimButton: [ ['.app-modal-content .app-modal-content-button', { claimDone: '::-p-text(Follow W-Community)' } ] ]
        // claimButton: '.claim-box-claim'
      },
      {
        taskEnter: [ '.active-task', '::-p-text(Active)', '::-p-text(Follow)' ],
        claimButton: [ ['.app-modal-content .app-modal-content-button', { claimDone: '::-p-text(Follow W-Community)' } ] ]
        // claimButton: '.claim-box-claim'
      }
      */  

    ],
    // evaluate: async () => await gBot.wcoinTasks()
  },


  'Flare FX': {
    optional: true,
    tgTitle: 'Flare X',
    tgSelector: '::-p-text(Flare X)',
    tgLink: '#@flarexgamebot',
    startDelay: 5000,
    startElem: '.sun-container',
    balanceElem: '[class*=leading]',
    claimButton: [ '.main-btn', 'back', '.main-btn' ],
  },

  'Vanilla': {
    optional: true,
    tgTitle: 'Vanilla Finance',
    tgLink: '#@Vanilla_Finance_Bot',
    tgRefLink: 'https://t.me/Vanilla_Finance_Bot/Vanillafinance?startapp=inviteId10062648',
    startElem: 'main section',
    // startElem: '#counter',
    // balanceElem: '[data-text^=LV]',
    closeModal: [ 'main + div .text-white:nth-last-child(1):has(.text-gray)' ],
    balanceElem: '#counter',
    // claimButton: [ 'button[role="tab"]:nth-child(2)[aria-selected=false]', 'button.transition-colors' ] // [ [ 'button.transition-colors', { noCheckDisabled: true } ] ]
    claimButton: [ 'button.transition-colors' ] // [ [ 'button.transition-colors', { noCheckDisabled: true } ] ]
  },

  'Yellow YesCoin': {
    optional: true,
    tgTitle: 'Yescoin',
    tgSelector: 'a[href="#7083067344"]',
    tgStartButtonsRole: 'link',
    tgLink: '#@theYescoin_bot',
    tgRefLink: 'https://t.me/theYescoin_bot/Yescoin?startapp=NsTJac',

    startElem: '.launch-background[class*="completed"]',
    balanceElem: '.coin-value',
    // actionsDelay: 5000, 
    closePopup: 'back',
    closeModal: [ 'back', '.main-popup', '[class^=tge] button', '.home-rebate-popup button' ],
    // closePopup: '::-p-text(Continue)',
    claimButton: [ [ '[class*=popup] .white', { last: true} ] ],
    /*
    tasks: [
      {
        taskEnter: [ '.daily-task-item', '::-p-text(Watch our newest)' ],
        claimButton: 'button.yellow' 
      },

      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(React)' ],
        claimButton: 'button.yellow',
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Binance)' ],
        claimButton: 'button.yellow',
      },
      
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Like the)' ],
        claimButton: 'button.yellow',
      },

      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Comment)' ],
        claimButton: 'button.yellow',
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Check out)' ],
        claimButton: 'button.yellow',
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Retweet)' ],
        claimButton: 'button.yellow' 
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Share)' ],
        claimButton: 'button.yellow' 
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Play)' ],
        claimButton: 'button.yellow'
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Claim Offline)' ],
        claimButton: 'button.yellow'
      },
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Use Full Recovery)' ],
        claimButton: '::-p-text(Full Recovery)'
      },
      
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Use Full Recovery)' ],
        claimButton: 'button.yellow'
      },
      
      {
        taskEnter: [ '.footer-tab .earn-text', '::-p-text(Daily Check-in)', '.checkin-btn' ],
        claimButton: 'button.white'
      },
      {
        taskEnter: [ '.footer-tab .earn-text' ],
        claimButton: '::-p-text(Claim)'
      }
    ]
    */
  },
  
    /*
  'Ton Station': {
    tgTitle: 'YesCoin GTeam',
    tgSelector: '::-p-text(YesCoin GTeam)',
    tgStartButtons: [ '[href*=tonstation]' ],
  }
  
 
  'Duck': {
    tgTitle: 'Duck',
    tgSelector: '::p-text(Duck)',
    closeModal: '[src="/icons/icon-close.svg"]',
    startElem: '[src="/logo/logo.png"]',
    claimButton: '::-p-text(Check-in)',
  }
  */
}


for (let name in gBots) {
  const gBot = gBots[name]
  if (!gBot.tgSelector) gBot.tgSelector = `::p-text(${gBot.tgTitle})`
  if (!gBot.name) gBot.name = name
}


export const gDef = {
  blueButtonPlayAndMenuSelectorA: '.bot-menu',
  blueButtonPlayAndMenuSelector: '.new-message-bot-commands',
  blueButtonPlaySelector: '.new-message-bot-commands-view:not(.hide)',
  
  startFrameInlineButtons: [
    'Go',
    'Play',
    'Open',
    'Enter',
    'Играть',
    'Открыть',
  ]
}


