// 开发者可以暴露自定义API供后加载脚本使用
console.log('preload')
const fs = require('fs')
const path = require('path')
const { exec } = require('child_process')

// ytools
const ytools = window.utools || window.ztools
// ytools end

function getFinderPath(callback) {
    if (process.platform !== 'darwin') {
        ytools.showNotification('此功能仅支持 macOS')
        return callback(null)
    }

    const script = 'tell application "Finder" to if (count of windows) > 0 then get POSIX path of (target of front window as text)'
    console.log('flow/script', script)
    
    exec(`osascript -e '${script}'`, (error, stdout, stderr) => {
        console.log('flow/exec', error, stdout, stderr)
        if (error) {
            console.error('获取 Finder 路径出错:', error)
            return callback(null)
        }
        
        let filePath = stdout.trim()
        if (!filePath) {
            return callback(null)
        }
        
        // 去掉路径末尾的斜杆
        filePath = filePath.replace(/\/$/, '')
        callback(filePath)
    })
}

ytools.onPluginEnter(({code, type, payload, optional}) => {
    console.log('用户进入插件', code, type, payload)
    if (code == 'copyPath-files') {
        ytools.copyText(payload[0].path)
        console.log('用户进入插件2')
        ytools.outPlugin()
        ytools.hideMainWindow()
        // ytools.showNotification('已复制')
        console.log('用户进入插件3')
    }
    else if (code == 'copyPath-window') {
        if (payload && payload.app === 'Finder.app') {
            getFinderPath((path) => {
                console.log('flow/path', path)
                ytools.copyText(path)
                ytools.outPlugin()
                ytools.hideMainWindow()
                // ytools.showNotification('已复制')
            })
        } else if (process.platform === 'win32' && payload && payload.app === 'explorer.exe') {
            // Windows 实现可以在此添加
            ytools.showNotification('Windows 下获取资源管理器路径功能暂未实现')
        } else {
            ytools.showNotification('不支持的应用程序')
        }
    }
    else if (code == 'copyPath-clone-window') {
        if (payload && payload.app === 'Finder.app') {
            getFinderPath((filePath) => {
                console.log('flow/path', filePath)
                if (fs.existsSync(filePath)) {
                    const stat = fs.statSync(filePath)
                    if (stat.isFile()) {
                        // 获取文件所在的目录
                        const dirPath = path.dirname(filePath)
                        // const cmd = `open -n "${dirPath}"`
                        const cmd = `osascript -e 'tell application "Finder"
    make new Finder window to (POSIX file "${dirPath}") as alias
    activate
end tell'`
                        exec(cmd, (error, stdout, stderr) => {
                            console.log('exec/err', error, stdout, stderr)
                            if (error) {
                                ytools.showNotification('命令执行失败')    
                                return
                            }
                        });
                        ytools.hideMainWindow()
                        ytools.outPlugin()
                    }
                    else if (stat.isDirectory()) {
                        // const cmd = `open -n "${filePath}"`
                        const cmd = `osascript -e 'tell application "Finder"
    make new Finder window to (POSIX file "${filePath}") as alias
    activate
end tell'`
                        exec(cmd, (error, stdout, stderr) => {
                            console.log('exec/err', error, stdout, stderr)
                            if (error) {
                                ytools.showNotification('命令执行失败')    
                                return
                            }
                        });
                        ytools.hideMainWindow()
                        ytools.outPlugin()
                    }
                    else {
                        ytools.showNotification('未知文件类型')    
                        ytools.hideMainWindow()
                        ytools.outPlugin()
                    }
                }
                else {
                    ytools.showNotification('路径不存在')
                    ytools.hideMainWindow()
                    ytools.outPlugin()
                }
            })
        } else if (process.platform === 'win32' && payload && payload.app === 'explorer.exe') {
            // Windows 实现可以在此添加
            ytools.showNotification('Windows 下获取资源管理器路径功能暂未实现')
        } else {
            ytools.showNotification('不支持的应用程序')
        }
    }
    
})

/* 
type 为 "files" 时， payload 值示例
[
	{
		"isFile": true,
		"isDirectory": false,
		"name": "demo.js",
		"path": "C:\\demo.js"
	}
]
*/

  