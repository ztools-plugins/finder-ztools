// 开发者可以暴露自定义API供后加载脚本使用
console.log('preload')
const fs = require('fs')
const path = require('path')
const { exec } = require('child_process')

function getFinderPath(callback) {
    if (process.platform !== 'darwin') {
        utools.showNotification('此功能仅支持 macOS')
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

utools.onPluginEnter(({code, type, payload, optional}) => {
    console.log('用户进入插件', code, type, payload)
    if (code == 'copyPath-files') {
        utools.copyText(payload[0].path)
        console.log('用户进入插件2')
        utools.outPlugin()
        utools.hideMainWindow()
        // utools.showNotification('已复制')
        console.log('用户进入插件3')
    }
    else if (code == 'copyPath-window') {
        if (payload && payload.app === 'Finder.app') {
            getFinderPath((path) => {
                console.log('flow/path', path)
                utools.copyText(path)
                utools.outPlugin()
                utools.hideMainWindow()
                // utools.showNotification('已复制')
            })
        } else if (process.platform === 'win32' && payload && payload.app === 'explorer.exe') {
            // Windows 实现可以在此添加
            utools.showNotification('Windows 下获取资源管理器路径功能暂未实现')
        } else {
            utools.showNotification('不支持的应用程序')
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
                                utools.showNotification('命令执行失败')    
                                return
                            }
                        });
                        window.utools.hideMainWindow()
                        window.utools.outPlugin()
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
                                utools.showNotification('命令执行失败')    
                                return
                            }
                        });
                        window.utools.hideMainWindow()
                        window.utools.outPlugin()
                    }
                    else {
                        utools.showNotification('未知文件类型')    
                        window.utools.hideMainWindow()
                        window.utools.outPlugin()
                    }
                }
                else {
                    utools.showNotification('路径不存在')
                    window.utools.hideMainWindow()
                    window.utools.outPlugin()
                }
            })
        } else if (process.platform === 'win32' && payload && payload.app === 'explorer.exe') {
            // Windows 实现可以在此添加
            utools.showNotification('Windows 下获取资源管理器路径功能暂未实现')
        } else {
            utools.showNotification('不支持的应用程序')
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

  