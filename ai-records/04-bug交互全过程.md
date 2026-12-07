# Bug 与问题交互全过程

记录开发过程中遇到的报错、环境缺失、方案调整及交互：`现象/报错 → 提问/决策 → AI 方案 → 实际修复 → 验证 → 状态`。

## 1. pandoc 未安装
- **现象/报错**：`pandoc : 无法将"pandoc"项识别为 cmdlet`，读取 Word 报告模板失败。
- **决策**：AI 自主调整。
- **AI 方案**：改用 Python 标准库 `zipfile` + `re` 直接解包 docx 的 `word/document.xml` 并提取文本。
- **实际修复**：执行 `python -c "import zipfile,re; ..."`，成功提取模板全部文字。
- **验证**：完整读到封面、实验目的、评分点、章节结构。
- **状态**：已解决。

## 2. defusedxml 模块缺失
- **现象/报错**：`ModuleNotFoundError: No module named 'defusedxml'`，docx skill 的 unpack.py 无法运行。
- **决策**：AI 自主调整。
- **AI 方案**：跳过 unpack.py，直接用 Python 标准库读取 docx XML（见第 1 条）。
- **实际修复**：同第 1 条。
- **验证**：成功。
- **状态**：已解决（绕过）。

## 3. 系统无 FFmpeg
- **现象/报错**：`where.exe ffmpeg` 返回 `INFO: Could not find files`，`ffmpeg -version` 报"无法识别"。
- **用户交互**：用户说"node 我已经手动安装好了，继续"（Node 从 v22 更新到 v24）。
- **AI 方案**：用 npm 包 `ffmpeg-static` 提供本地 FFmpeg 二进制，不污染系统环境。
- **实际修复**：`npm install ffmpeg-static`，得到 FFmpeg 6.1.1。
- **验证**：`ffmpeg -version` 正常输出。
- **状态**：已解决。

## 4. 用户取消首次安装命令
- **现象**：用户取消了 `npm init + npm install ffmpeg-static` 的执行。
- **用户交互**：用户说"node 我已经手动安装好了，继续"——判断用户误以为缺的是 Node。
- **AI 方案**：重新确认 Node/npm 版本，向用户说明缺的是 FFmpeg 而非 Node，然后重试安装。
- **实际修复**：重新执行安装命令，成功。
- **状态**：已解决。

## 5. playwright-cli 未安装
- **现象/报错**：`playwright-cli : 无法将"playwright-cli"项识别为 cmdlet`。
- **决策**：AI 自主调整。
- **AI 方案**：改用 IDE 内置浏览器预览测试页，并用 FFmpeg 回读 m3u8 做等价播放验证。
- **实际修复**：`preview_url` 打开测试页；`ffmpeg -i out/index.m3u8 -f null -` 完整解码 10 秒无报错。
- **验证**：m3u8/ts HTTP 200，解码无 Error。
- **状态**：已解决（等价验证）。

## 6. 交互记录文件找不到
- **用户交互**：用户问"我和你的交互过程的文件在哪，我没找到"。
- **原因**：此前按用户"不急着正式开工"的要求，只建了 `hls-test/验证记录.md`，未建立完整的 `ai-records/` 目录。
- **AI 方案**：立即补齐 `ai-records/` 全套记录文件，并追加对话交互记录。
- **状态**：已解决。

## 7. extract_pptx.py 语法错误
- **现象/报错**：`SyntaxError: f-string expression part cannot include a backslash`，出现在 `f'[slide {re.search(r"(\d+)", s).group(1)}]'`。
- **场景**：读取 52 个课件提取第三方库清单时写的临时脚本。
- **AI 方案**：Python 3.11 的 f-string 表达式部分不能包含反斜杠，把 `re.search(...).group(1)` 提到 f-string 外先赋给变量 `num`，再拼接字符串。
- **实际修复**：`num = re.search(r'(\d+)', s).group(1); texts.append('[slide ' + num + '] ' + line)`。
- **验证**：脚本重新运行成功，提取 147190 字符。
- **状态**：已解决。

## 8. git push 卡住（大文件 + 网络）
- **现象**：`git push -u origin main` 多次被放到后台，仓库 API 显示 size 始终 0 KB，多个 git 进程挂起。
- **用户交互**：用户发现没挂梯子，启动 Steam++ 后重试，仍卡住（git 未走代理）。
- **AI 方案**：终止 git 进程，改用 GitHub REST API（Contents API + Release Assets）直连上传。
- **实际修复**：Python 脚本通过 API 逐个上传文件；大文件（课程ppt.zip 97MB、两个安装包）通过 Release Assets 上传。
- **验证**：仓库根目录 6 项、ai-records 7 项、Release 3 个附件全部确认。
- **状态**：已解决。

## 9. PowerShell 脚本中文路径失效
- **现象**：`upload_github.ps1` 只上传了英文文件名，中文文件（要求.txt、ai-records 等）全部 MISS。
- **原因**：PowerShell 5.1 读取 UTF-8 无 BOM 脚本时中文路径乱码。
- **AI 方案**：改用 Python 脚本（UTF-8 原生支持）通过 API 上传。
- **验证**：`upload_github.py` 成功上传全部中文文件名文件。
- **状态**：已解决。

## 10. API 更新文件 422 错误
- **现象**：`PUT /contents/...` 更新已存在文件返回 `HTTP 422: Unprocessable Entity`。
- **原因**：GitHub Contents API 更新文件必须带当前文件的 SHA。
- **AI 方案**：先 GET 获取当前 SHA，再 PUT 时带上 `sha` 字段。
- **验证**：`sync_two.py` 成功更新总结与清单。
- **状态**：已解决。

## 11. Release 中文附件名被 GitHub 自动改写
- **现象**：上传 `课程ppt.zip` 后 GitHub 显示为 `ppt.zip`，用 PATCH 改名仍返回 `ppt.zip`。
- **原因**：GitHub Release Assets 会自动将非 ASCII 文件名转为 ASCII。
- **AI 方案**：不强行改名，在 Release 描述中注明 `ppt.zip` 即课程课件打包（52 个 PPT）。
- **状态**：已解决（接受平台行为）。
