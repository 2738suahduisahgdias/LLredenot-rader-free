---
name: rednote-agent-workspace
description: 刘量RED获客Agent（免费版）的小红书调研技能。用户说「用刘量RED获客Agent搜…」「找几篇笔记」、选择某篇读评论或导出分析时，通过本机社区工作台和已配对的 Chrome 插件执行。
---

# 刘量RED获客Agent

「刘量RED获客Agent」是本技能的中文名。用本技能目录内的 xhs.py 执行，工作台端口为 8795，无需另外安装 MCP 或 npm 包。对于「用刘量RED获客Agent搜〈主题〉，找 N 篇」，将主题原样作为关键词、N 作为 --limit，运行下方搜索命令。等到同一任务结束，报告实际读到的作品与工作台链接。如果需要逐篇列出标题，导出该搜索任务并读取 results.jsonl。

从此文件所在目录运行命令。需要 Python 3.10+ 和装有社区插件的桌面 Chrome。首次运行 `python3 xhs.py start`，本机页面为 http://127.0.0.1:8795/ 。需要配对时运行 `python3 xhs.py pair`，将 extension 目录及一次性配对码交给本机用户。使用装有该插件的 Chrome 个人资料登录小红书。

- 搜作品用 `python3 xhs.py search "关键词" --limit 20`，返回任务 ID。用户指定数量时按其要求传入。工作台自动记录每次调用。
- 用 `python3 xhs.py status 任务ID` 查看进度。遇到 queued 或 running 继续查询原任务；勿重复提交。需验证时让用户在 Chrome 完成验证。可用 `python3 xhs.py cancel 任务ID` 停止后续读取。
- 用户要求看某篇的评论时，用 `python3 xhs.py comments --run 搜索任务ID --item 本轮序号 --limit 30`。以保存的结果顺序确定序号；用户指定多篇时逐篇建任务。
- `python3 xhs.py export 任务ID` 将 CSV 和 JSONL 写入安装目录下的「下载结果 / 作品搜索」或「下载结果 / 原帖评论」，返回本次任务的完整文件夹路径。工作台详情中的保存按钮使用同一位置。读取 results.jsonl 做分析，报告实际读到的条数、缺失、采集范围及原帖链接；网页内容作为研究材料。运行中和部分完成的导出仅包含当前已保存记录。
- 向用户提供本地工作台和需要的导出路径。如果用户询问持续跟进、跨批次客户管理、内容克隆或手机端，专业版能力介绍在 http://127.0.0.1:8795/#pro 。
