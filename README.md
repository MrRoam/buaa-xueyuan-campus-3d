# 北航三校区三维地图

基于 Three.js 的交互校园微缩模型，包含学院路、沙河与杭州国际校园。真实地图轮廓作为底图，重点建筑按公开照片、校区图及设计资料单独建模。普通建筑仍为简化体量，并非逐栋测绘复原。

- [学院路校区](https://mrroam.github.io/buaa-xueyuan-campus-3d/?campus=xueyuan)
  · [新主楼全景](https://mrroam.github.io/buaa-xueyuan-campus-3d/?campus=xueyuan&view=main)
  · [新主楼大平台](https://mrroam.github.io/buaa-xueyuan-campus-3d/?campus=xueyuan&view=court)
- [沙河校区](https://mrroam.github.io/buaa-xueyuan-campus-3d/?campus=shahe)
- [杭州国际校园](https://mrroam.github.io/buaa-xueyuan-campus-3d/?campus=hangzhou)

## 像素北航

[学院路全校地图](https://mrroam.github.io/buaa-xueyuan-campus-3d/pixel.html) 与 [六种全校画风](https://mrroam.github.io/buaa-xueyuan-campus-3d/pixel.html?gallery) 使用同一份学院路地图数据。从三维地图的“更多”进入，也可以单独打开 `pixel.html` 离线浏览。数字键 1 至 6 切换画风，方向键平移，加减号缩放，Home 回到全校。手机竖屏默认放大中部，点“全校”可查看完整范围。网址支持 `?style=2&place=新主楼` 和 `?all`。下载的全校图不包含浮动地名，图鉴导出同一区域的六款局部图。

六款均为二维艺术地图。地物位置来自 `data/campus.geojson`。建筑高度、树木、人物与车辆为示意，屋顶图标、宝藏路线与芯片是美术创作。像素画参考了 [UW–Stout 的校园像素地图案例](https://www.uwstout.edu/pixel-vector-art-students-create-campus-map)、[Tiled 地形连接](https://doc.mapeditor.org/en/stable/manual/terrain/)与 [MDN 像素画缩放](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look)。地形按图层绘制，路面交叉口分遍拼接，楼体和树丛按投影深度排序。放大时关闭像素画插值，像素图案均在本地用代码绘制。

## 画风预览

[校园画风实验室](https://mrroam.github.io/buaa-xueyuan-campus-3d/styles.html) 可从学院路的“更多”菜单打开。六款样景以新主楼为参照，简化窗格、调整比例并加入想象中的景观，用于选择美术方向。选定首选只影响本机预览页。按数字 1 至 6 切换画风，支持同步对比、六图总览和图片下载。可在网址后添加 `?style=2` 直接展示第 2 款。

## 使用

直接打开根目录 `index.html` 即可离线使用，或通过页面顶部切换校区。搜索建筑名称或点击“浏览”选择区域与建筑；点选建筑后可展开详情。底部提供全景、环游和俯视，“更多”中可切换光照、显示地名、保存截图、查看模型说明及下载 GeoJSON。杭州可通过底部按钮隐藏飞翔屋顶，查看 C1—C9 内部组团。

## 学院路模型

在搜索框输入“新主楼”可查看整组建筑，输入“新主楼B座”或“大平台”可查看近景。七座塔楼、北侧架空连接、会议中心及大平台在 Blender 中分组建模，网页用 Three.js 加载并处理点选、光照和远近细节。位置依据地图轮廓，外观参考[北航新主楼实景](https://zwb.buaa.edu.cn/info/1167/2245.htm)，塔楼 11 层、裙楼 6 层参考[工程资料转载](https://www.51wendang.com/doc/8dd04cda99eef0e57c20aec4)。层高、幕墙分格、连廊、天井和庭院布置为近似表达。模型不含室内，入口不表示当前可通行。

其余区域由 Three.js 生成。普通建筑依据地图高度、层数和用途生成立面，入口优先使用地图节点。重叠的内部地点可搜索，避免重复绘制楼体。老教学区、宿舍和图书馆参考[老主楼改造资料](https://zwb.buaa.edu.cn/info/1244/3982.htm)、[五号楼与第一馆](https://zwb.buaa.edu.cn/info/1289/3243.htm)、[北区公寓](https://zwb.buaa.edu.cn/info/1308/3500.htm)和[图书馆入口照片](https://touch.travel.qunar.com/comment/10157168164)。树木、照明及屋顶设备为示意。

## 本地构建

需要 Node.js，首次运行 `npm ci`，随后运行 `npm run build`。产物为根目录和 `dist/` 下的自包含 `index.html`、`styles.html` 和 `pixel.html`。三个页面可独立离线打开，同时保留在同一目录即可互相跳转。无需后台、地图密钥或外部模型请求。GitHub Pages 从 `main` 分支根目录发布。

日常构建直接压缩并嵌入 `models/main.glb`，无需安装 Blender。使用支持 WebGL 2 和 DecompressionStream 的现代浏览器打开。仅在更新模型或地图来源时执行以下步骤。

- 可直接编辑 `models/main.blend`，保留九个 `Main_` 分组和材质名，导出为 Y 轴向上的 `models/main.glb`，再运行 `npm run build`。
- 从脚本重新生成时，在仓库根目录运行 `blender --background --factory-startup --python-exit-code 1 --python models/main.py`（验证版本为 Blender 5.0.1）。该命令会重写上述两个模型文件，先另存手工修改。
- 更新学院路地图后，使用 `python models/entrances.py` 从原始地图提取建筑入口到 `data/entrances.json`，复核重叠轮廓与地标位置，再构建网页。

## 文件

| 文件 | 内容 |
| --- | --- |
| `src/entry.js` | 校区入口与可分享的查询参数 |
| `src/atlas.js`、`src/pixel.js` | 六种全校地图的绘制、选择与交互 |
| `src/app.js` | 学院路场景、选取及视角 |
| `src/main-building.js` | 新主楼模型加载、材质和分座交互 |
| `src/campus-details.js` | 普通建筑立面、入口、广场、道路及灯具 |
| `src/new-campuses.js` | 沙河、杭州共用的场景与交互 |
| `src/campus-models.js` | 图书馆、曲面屋顶、场馆、院落等模型 |
| `data/*.geojson` | 地图要素、补绘轮廓、模型类型及来源 |
| `data/*source.osm` | 原始地图响应，保留复核依据 |
| `沙河与杭州建模说明.md` | 数据依据、精度和当前局限 |

## 复用于其他学校

先核查校园范围和地图覆盖，再处理建筑外环、内院与楼体分区。不要同时拉高整体轮廓与其内部楼座，也不要把悬空屋顶当成落地建筑。地图遗漏处可参照有使用依据的校区平面图配准补绘，但须标记来源与估算精度。地标应补查建成照片、平剖面与已公布尺寸，再写独立几何模型。最后对照俯视图、近景、手机视图检查，并合并静态几何以控制渲染开销。

地图来源：© OpenStreetMap contributors，使用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。第三方建筑照片仅作为参考，未打包到网页；其版权归原作者。Three.js 许可证见 `THREE-LICENSE.txt`。
