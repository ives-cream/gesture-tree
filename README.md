# Gesture Tree｜掌心聖誕

結合 **GDG 四色風格**、**聖誕節慶氛圍** 與 **手勢互動** 的 3D 網頁專案。

## 目前進度：Phase 1（基本網站與 3D 聖誕樹）

- 白色與淡冰藍冬季視覺介面，搭配深藍字體與 Google 四色（藍 `#4285F4`、紅 `#EA4335`、黃 `#FBBC05`、綠 `#34A853`）點綴
- 頂部四色聖誕燈串、柔和雪花與程式括號裝飾（`< >`、`{ }`、`( )`、`[ ]`）
- Three.js（固定版本 `0.170.0`）打造的立體綠色粒子聖誕樹
- 發光立體頂部星星、四色螺旋燈串（支援三種燈效模式）與樹下立體禮物盒
- 滑鼠與觸控左右拖曳旋轉（含慣性緩衝與自動慢速旋轉）
- 響應式版面：桌機預留左側裝飾盤與右側手勢預覽；手機版採底部抽屜設計，避免遮擋中央聖誕樹
- 所有發布用檔案均位於 `docs/` 並採用相對路徑，方便後續部署至 GitHub Pages

## 專案結構

```text
gesture-tree/
├── README.md
└── docs/                    # GitHub Pages 發布目錄
    ├── index.html
    ├── css/
    │   └── styles.css
    └── js/
        ├── config.js        # 配色、效能與場景常數設定
        ├── main.js          # 應用程式進入點
        ├── controls/
        │   └── dragRotate.js
        ├── scene/
        │   ├── createScene.js
        │   ├── createTree.js
        │   ├── createStar.js
        │   ├── createLights.js
        │   ├── createGifts.js
        │   ├── createSnow.js
        │   └── textures.js
        └── ui/
            └── panels.js
```

## 本機啟動方式

請在 `gesture-tree/` 目錄下啟動任意靜態伺服器，例如使用 Python：

```bash
python3 -m http.server 8080 --directory docs
```

接著在瀏覽器開啟 `http://localhost:8080` 即可體驗。
