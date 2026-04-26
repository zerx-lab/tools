/**
 * git-memo/lib.ts — Git 命令速查表
 *
 * 设计要点:
 * - 静态 GitCommand 列表, 覆盖 9 个分类: 基础 / 分支 / 远程 / 撤销 / 标签 / 暂存 / 日志 / 高级 / 配置
 * - 每条至少包含 cmd / desc / category, 大部分附带 example 帮助记忆
 * - searchGitCommands 在 cmd / desc / category 上做大小写不敏感子串匹配
 * - 总条目 ≥ 40, 实际 60+
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface GitCommand {
	/** 命令本身 (尽量保留可直接复制粘贴的形态) */
	cmd: string;
	/** 简体中文一句话描述 */
	desc: string;
	/** 分类 (中文) */
	category: string;
	/** 可选: 示例命令或备注 */
	example?: string;
}

/* ═══════════════════════════════════════════════════════════════
   命令数据
   ═══════════════════════════════════════════════════════════════ */

export const GIT_COMMANDS: GitCommand[] = [
	/* ─── 基础 ─── */
	{
		cmd: "git init",
		desc: "在当前目录初始化新的 Git 仓库",
		category: "基础",
		example: "git init",
	},
	{
		cmd: "git clone <url>",
		desc: "克隆远程仓库到本地",
		category: "基础",
		example: "git clone https://github.com/user/repo.git",
	},
	{
		cmd: "git status",
		desc: "查看工作区与暂存区状态",
		category: "基础",
		example: "git status -sb",
	},
	{
		cmd: "git add <path>",
		desc: "把文件加入暂存区",
		category: "基础",
		example: "git add . / git add -p",
	},
	{
		cmd: "git commit -m <msg>",
		desc: "提交暂存区到本地仓库",
		category: "基础",
		example: 'git commit -m "feat: add login"',
	},
	{
		cmd: "git commit --amend",
		desc: "修改最近一次提交 (信息或内容)",
		category: "基础",
		example: "git commit --amend --no-edit",
	},
	{
		cmd: "git diff",
		desc: "查看工作区与暂存区差异",
		category: "基础",
		example: "git diff --staged",
	},
	{
		cmd: "git mv <src> <dst>",
		desc: "重命名 / 移动受版本控制的文件",
		category: "基础",
	},
	{
		cmd: "git rm <path>",
		desc: "删除文件并加入暂存区",
		category: "基础",
		example: "git rm --cached file (仅取消跟踪)",
	},

	/* ─── 分支 ─── */
	{
		cmd: "git branch",
		desc: "列出本地分支",
		category: "分支",
		example: "git branch -a (含远程)",
	},
	{
		cmd: "git branch <name>",
		desc: "创建新分支 (不切换)",
		category: "分支",
	},
	{
		cmd: "git checkout <branch>",
		desc: "切换分支 (旧式语法)",
		category: "分支",
	},
	{
		cmd: "git switch <branch>",
		desc: "切换分支 (推荐, Git 2.23+)",
		category: "分支",
		example: "git switch -c feature/x (创建并切换)",
	},
	{
		cmd: "git checkout -b <name>",
		desc: "创建并切换到新分支",
		category: "分支",
	},
	{
		cmd: "git branch -d <name>",
		desc: "删除已合并的本地分支",
		category: "分支",
		example: "git branch -D <name> (强制删除)",
	},
	{
		cmd: "git branch -m <new>",
		desc: "重命名当前分支",
		category: "分支",
	},
	{
		cmd: "git merge <branch>",
		desc: "把指定分支合并到当前分支",
		category: "分支",
		example: "git merge --no-ff feature/x",
	},
	{
		cmd: "git rebase <branch>",
		desc: "把当前分支的提交变基到目标分支顶部",
		category: "分支",
		example: "git rebase -i HEAD~3 (交互式)",
	},

	/* ─── 远程 ─── */
	{
		cmd: "git remote -v",
		desc: "列出远程仓库地址",
		category: "远程",
	},
	{
		cmd: "git remote add <name> <url>",
		desc: "添加远程仓库",
		category: "远程",
		example: "git remote add origin https://...",
	},
	{
		cmd: "git remote set-url <name> <url>",
		desc: "修改远程仓库地址",
		category: "远程",
	},
	{
		cmd: "git fetch",
		desc: "从远程拉取最新引用 (不合并)",
		category: "远程",
		example: "git fetch --all --prune",
	},
	{
		cmd: "git pull",
		desc: "拉取并合并远程分支到当前分支",
		category: "远程",
		example: "git pull --rebase",
	},
	{
		cmd: "git push",
		desc: "推送当前分支到远程",
		category: "远程",
		example: "git push -u origin <branch>",
	},
	{
		cmd: "git push --force-with-lease",
		desc: "安全的强制推送 (避免覆盖他人提交)",
		category: "远程",
	},
	{
		cmd: "git push origin --delete <branch>",
		desc: "删除远程分支",
		category: "远程",
	},

	/* ─── 撤销 ─── */
	{
		cmd: "git restore <path>",
		desc: "丢弃工作区修改 (Git 2.23+)",
		category: "撤销",
		example: "git restore --staged <path> (取消暂存)",
	},
	{
		cmd: "git checkout -- <path>",
		desc: "丢弃工作区修改 (旧式语法)",
		category: "撤销",
	},
	{
		cmd: "git reset HEAD <path>",
		desc: "把文件从暂存区撤回到工作区",
		category: "撤销",
	},
	{
		cmd: "git reset --soft HEAD~1",
		desc: "撤销上一次提交, 保留更改在暂存区",
		category: "撤销",
	},
	{
		cmd: "git reset --mixed HEAD~1",
		desc: "撤销上一次提交, 保留更改在工作区 (默认)",
		category: "撤销",
	},
	{
		cmd: "git reset --hard HEAD~1",
		desc: "撤销上一次提交并丢弃所有更改 (危险)",
		category: "撤销",
	},
	{
		cmd: "git revert <commit>",
		desc: "生成一个反向提交以撤销目标提交",
		category: "撤销",
	},
	{
		cmd: "git clean -fd",
		desc: "删除未跟踪的文件与目录",
		category: "撤销",
		example: "git clean -n (先预演)",
	},

	/* ─── 标签 ─── */
	{
		cmd: "git tag",
		desc: "列出全部标签",
		category: "标签",
		example: "git tag -l 'v1.*'",
	},
	{
		cmd: "git tag <name>",
		desc: "在当前提交上创建轻量标签",
		category: "标签",
	},
	{
		cmd: "git tag -a <name> -m <msg>",
		desc: "创建带注解的标签",
		category: "标签",
		example: 'git tag -a v1.0.0 -m "release"',
	},
	{
		cmd: "git push origin <tag>",
		desc: "推送单个标签到远程",
		category: "标签",
		example: "git push origin --tags (推送全部)",
	},
	{
		cmd: "git tag -d <name>",
		desc: "删除本地标签",
		category: "标签",
	},
	{
		cmd: "git push origin :refs/tags/<tag>",
		desc: "删除远程标签",
		category: "标签",
	},

	/* ─── 暂存 ─── */
	{
		cmd: "git stash",
		desc: "把当前工作区改动暂存到 stash 栈",
		category: "暂存",
		example: 'git stash push -m "wip"',
	},
	{
		cmd: "git stash list",
		desc: "查看所有 stash 条目",
		category: "暂存",
	},
	{
		cmd: "git stash pop",
		desc: "恢复最近 stash 并从栈中移除",
		category: "暂存",
	},
	{
		cmd: "git stash apply <id>",
		desc: "恢复指定 stash, 不从栈中移除",
		category: "暂存",
	},
	{
		cmd: "git stash drop <id>",
		desc: "丢弃指定 stash 条目",
		category: "暂存",
	},
	{
		cmd: "git stash clear",
		desc: "清空所有 stash",
		category: "暂存",
	},

	/* ─── 日志 ─── */
	{
		cmd: "git log",
		desc: "查看提交历史",
		category: "日志",
		example: "git log --oneline --graph --all",
	},
	{
		cmd: "git log -p <path>",
		desc: "查看指定文件的提交差异历史",
		category: "日志",
	},
	{
		cmd: "git log --since=<date>",
		desc: "按时间过滤提交",
		category: "日志",
		example: 'git log --since="1 week ago"',
	},
	{
		cmd: "git show <commit>",
		desc: "查看某次提交的详情与变更",
		category: "日志",
	},
	{
		cmd: "git blame <file>",
		desc: "逐行追溯文件最近一次修改者",
		category: "日志",
	},
	{
		cmd: "git reflog",
		desc: "查看 HEAD 移动历史 (找回丢失提交)",
		category: "日志",
	},
	{
		cmd: "git shortlog -s -n",
		desc: "按作者统计提交次数",
		category: "日志",
	},

	/* ─── 高级 ─── */
	{
		cmd: "git cherry-pick <commit>",
		desc: "把指定提交挑到当前分支",
		category: "高级",
	},
	{
		cmd: "git rebase -i HEAD~<n>",
		desc: "交互式变基 (合并 / 改写最近 n 个提交)",
		category: "高级",
	},
	{
		cmd: "git bisect start",
		desc: "二分查找定位引入 bug 的提交",
		category: "高级",
		example: "git bisect good <c> / git bisect bad <c>",
	},
	{
		cmd: "git submodule add <url>",
		desc: "添加子模块",
		category: "高级",
		example: "git submodule update --init --recursive",
	},
	{
		cmd: "git worktree add <path> <branch>",
		desc: "在另一目录上同时检出第二个工作树",
		category: "高级",
	},
	{
		cmd: "git archive --format=zip HEAD -o out.zip",
		desc: "把当前快照打包为压缩文件",
		category: "高级",
	},
	{
		cmd: "git filter-repo --path <p> --invert-paths",
		desc: "重写历史以彻底删除文件 (推荐替代 filter-branch)",
		category: "高级",
	},

	/* ─── 配置 ─── */
	{
		cmd: "git config --global user.name <name>",
		desc: "设置全局提交用户名",
		category: "配置",
	},
	{
		cmd: "git config --global user.email <email>",
		desc: "设置全局提交邮箱",
		category: "配置",
	},
	{
		cmd: "git config --global core.editor <editor>",
		desc: "设置默认编辑器",
		category: "配置",
		example: 'git config --global core.editor "code --wait"',
	},
	{
		cmd: "git config --global init.defaultBranch main",
		desc: "把新仓库默认分支改为 main",
		category: "配置",
	},
	{
		cmd: "git config --global alias.<name> <cmd>",
		desc: "定义命令别名",
		category: "配置",
		example: "git config --global alias.co checkout",
	},
	{
		cmd: "git config --list",
		desc: "列出全部生效的配置项",
		category: "配置",
		example: "git config --list --show-origin",
	},
];

/* ═══════════════════════════════════════════════════════════════
   查询
   ═══════════════════════════════════════════════════════════════ */

/**
 * 在 cmd / desc / category 上做大小写不敏感子串匹配
 *
 * - 空查询返回全部
 * - 输入会自动 trim
 *
 * @example
 *   searchGitCommands("rebase")  // 含 rebase 的全部命令
 *   searchGitCommands("撤销")    // 撤销分类下的全部命令
 */
export const searchGitCommands = (query: string): GitCommand[] => {
	if (typeof query !== "string") return [];
	const q = query.trim().toLowerCase();
	if (q.length === 0) return GIT_COMMANDS.slice();

	return GIT_COMMANDS.filter((g) => {
		if (g.cmd.toLowerCase().includes(q)) return true;
		if (g.desc.toLowerCase().includes(q)) return true;
		if (g.category.toLowerCase().includes(q)) return true;
		if (g.example && g.example.toLowerCase().includes(q)) return true;
		return false;
	});
};
