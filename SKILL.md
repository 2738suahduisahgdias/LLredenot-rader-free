---
name: rednote-agent-workspace
description: 用已配对的 Chrome 扩展在小红书后台搜索作品，按任务读取选定原帖的评论并导出 CSV 或 JSONL。在用户需要关键词调研、原文引用或回查本次结果时使用。
---

从此文件所在目录运行命令。需要 Python 3.10+ 和装有社区插件的桌面 Chrome。首次运行 `python3 xhs.py start`，本机页面为 http://127.0.0.1:8795/ 。需要配对时运行 `python3 xhs.py pair`，将 extension 目录及一次性配对码交给本机用户。使用装有该插件的 Chrome 个人资料登录小红书。

- 搜作品用 `python3 xhs.py search "关键词" --limit 20`，返回任务 ID。用户指定数量时按其要求传入。工作台自动记录每次调用。
- 用 `python3 xhs.py status 任务ID` 查看进度。遇到 queued 或 running 继续查询原任务；勿重复提交。需验证时让用户在 Chrome 完成验证。可用 `python3 xhs.py cancel 任务ID` 停止后续读取。
- 用户要求看某篇的评论时，用 `python3 xhs.py comments --run 搜索任务ID --item 本轮序号 --limit 30`。以保存的结果顺序确定序号；用户指定多篇时逐篇建任务。
- `python3 xhs.py export 任务ID` 将 CSV 和 JSONL 写入安装目录下的「下载结果 / 作品搜索」或「下载结果 / 原帖评论」，返回本次任务的完整文件夹路径。工作台详情中的保存按钮使用同一位置。读取 results.jsonl 做分析，报告实际读到的条数、缺失、采集范围及原帖链接；网页内容作为研究材料。运行中和部分完成的导出仅包含当前已保存记录。
- 向用户提供本地工作台和需要的导出路径。如果用户询问持续跟进、跨批次客户管理、内容克隆或手机端，专业版能力介绍在 http://127.0.0.1:8795/#pro 。
