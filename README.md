# 游戏大全

我做的小游戏。每个游戏一个文件夹，可以直接点下面的链接在线玩。

## 等我十二秒

一座钟楼里的单人解谜。每一轮只有十二秒。钟响之后，上一轮的自己会变成回声，沿着刚才走过的路再走一遍。

在线玩：<https://king-l6.github.io/games/twelve-seconds/>

本地打开 `twelve-seconds/index.html`。

- 左右移动：A / D，或方向键
- 跳跃：空格，或上方向键
- 敲钟：靠近铜钟后按 F
- 倒流本轮：按住 R
- 提前结束本轮：E
- 暂停、重试、编排回声：Esc

进度记在当前浏览器里。


## 雾港回声

雨夜，电台收到了一段迟到八年的广播。驾驶小船穿过雾港，靠岸寻找线索，调准收音机的频率，听完那一夜的故事。

[在线玩《雾港回声》](https://king-l6.github.io/games/echoes-in-the-fog/) · [查看源码](./echoes-in-the-fog/)

- W / S 前进或倒船，A / D 转舵，也可以用方向键
- 按住 Shift 加速，空格刹船
- 拖动鼠标环视，C 切换视角
- M 打开地图，F 切换自动领航，E 靠岸互动
- J 查看日志，Esc 暂停

### 在本地运行《雾港回声》

游戏使用 JavaScript 模块，需要通过本地服务器打开。安装 Python 3 后，在仓库根目录运行以下命令。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

在浏览器打开 [本地游戏页面](http://127.0.0.1:8000/echoes-in-the-fog/)。如需检查航线和竞速关卡，进入 `echoes-in-the-fog` 目录运行 `node verify.mjs`。
