# 果盘 · GUOPAN MAC 镜像库

静态文档/导航站源码。线上地址：

- 默认域：https://guopan.pages.dev/
- 自定义域：https://appleguopan.cc.cd/

## 目录结构

```
index.html                首页跳转
community.html            留言板
docs/                     文档中心（镜像、BootCamp 驱动、软件、安装教程）
assets/                   样式、脚本、图片
```

## 部署方式

Cloudflare Pages 连接本 GitHub 仓库后自动部署：

- 构建命令：留空（纯静态）
- 构建输出目录：`.`（仓库根目录）
- 生产分支：`main`
- 每次 `main` 分支推送都会触发一次新部署

## 更新网站

直接在本仓库编辑 HTML / CSS / JS 文件并提交到 `main`，Cloudflare Pages 会自动同步。也可以 `git clone` 到本地改完再 push。

## 备注

- 页面里的 `/api` 接口（留言板、捐赠登录）当前线上未部署服务端，前端调用会回落到首页 HTML。需要恢复时得另外补 Pages Functions / D1，纯静态仓库不包含这部分。
- 站点外链指向 Apple 官方下载地址与第三方镜像站，仓库本身不含二进制文件。
