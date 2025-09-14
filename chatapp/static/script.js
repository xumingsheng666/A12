// 赛博朋克聊天机器人 JavaScript

class CyberChatBot {
    constructor() {
        this.chatMessages = document.getElementById('chatMessages');
        this.textForm = document.getElementById('textForm');
        this.textInput = document.getElementById('textInput');
        this.audioFile = document.getElementById('audioFile');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        
        this.initEventListeners();
        this.playInitSound();
    }

    initEventListeners() {
        // 文字表单提交
        this.textForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleTextSubmit();
        });

        // 音频文件选择
        this.audioFile.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleAudioUpload(e.target.files[0]);
            }
        });

        // 回车键发送消息
        this.textInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleTextSubmit();
            }
        });

        // 输入框获得焦点时的特效
        this.textInput.addEventListener('focus', () => {
            this.addInputGlow();
        });

        this.textInput.addEventListener('blur', () => {
            this.removeInputGlow();
        });
    }

    playInitSound() {
        // 创建启动音效（可选）
        console.log('🤖 赛博朋克聊天机器人已启动');
    }

    addInputGlow() {
        this.textInput.style.boxShadow = '0 0 30px rgba(0, 255, 255, 0.6)';
    }

    removeInputGlow() {
        this.textInput.style.boxShadow = '';
    }

    async handleTextSubmit() {
        const userText = this.textInput.value.trim();
        
        if (!userText) {
            this.showError('请输入消息内容');
            return;
        }

        // 添加用户消息到聊天
        this.addMessage(userText, 'user');
        
        // 清空输入框
        this.textInput.value = '';
        
        // 显示加载状态
        this.showLoading('正在思考...');

        try {
            // 发送请求到后端
            const formData = new FormData();
            formData.append('user_text', userText);

            const response = await fetch('/api/chat', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                // 添加机器人回复到聊天
                this.addMessage(data.response, 'bot');
                this.playMessageSound();
            } else {
                this.showError(data.detail || '发送消息失败');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showError('网络连接错误，请重试');
        } finally {
            this.hideLoading();
        }
    }

    async handleAudioUpload(file) {
        // 验证文件大小和格式
        if (!this.validateAudioFile(file)) {
            return;
        }

        // 显示加载状态
        this.showLoading('正在处理音频...');

        try {
            const formData = new FormData();
            formData.append('audio', file);

            const response = await fetch('/api/audio-chat', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                // 显示转录文本（如果有）
                if (data.transcription) {
                    this.addMessage(`🎤 ${data.transcription}`, 'user', data.transcription);
                }
                
                // 添加机器人回复
                this.addMessage(data.response, 'bot');
                this.playMessageSound();
            } else {
                this.showError(data.error || '音频处理失败');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showError('音频上传失败，请重试');
        } finally {
            this.hideLoading();
            // 清空文件选择
            this.audioFile.value = '';
        }
    }

    validateAudioFile(file) {
        // 检查文件大小（4MB）
        const maxSize = 4 * 1024 * 1024;
        if (file.size > maxSize) {
            this.showError('文件大小不能超过 4MB');
            return false;
        }

        // 检查文件格式
        const allowedTypes = ['audio/wav', 'audio/mpeg', 'audio/mp3'];
        if (!allowedTypes.includes(file.type)) {
            this.showError('只支持 WAV 和 MP3 格式的音频文件');
            return false;
        }

        return true;
    }

    addMessage(text, sender, transcription = null) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;

        const currentTime = new Date().toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit'
        });

        let messageHTML = '';
        
        if (sender === 'user') {
            messageHTML = `
                <div class="message-content">
                    ${transcription ? `<div class="transcription">转录: ${transcription}</div>` : ''}
                    <div class="message-text">${this.escapeHtml(text)}</div>
                    <div class="message-time">${currentTime}</div>
                </div>
                <div class="message-avatar">
                    <div class="avatar-icon">👤</div>
                </div>
            `;
        } else {
            messageHTML = `
                <div class="message-avatar">
                    <div class="avatar-icon">🤖</div>
                </div>
                <div class="message-content">
                    <div class="message-text">${this.escapeHtml(text)}</div>
                    <div class="message-time">${currentTime}</div>
                </div>
            `;
        }

        messageDiv.innerHTML = messageHTML;
        this.chatMessages.appendChild(messageDiv);

        // 滚动到底部
        this.scrollToBottom();

        // 添加打字机效果
        if (sender === 'bot') {
            this.animateTyping(messageDiv.querySelector('.message-text'));
        }
    }

    animateTyping(element) {
        const text = element.textContent;
        element.textContent = '';
        element.style.borderRight = '2px solid var(--primary-cyan)';
        
        let index = 0;
        const typeInterval = setInterval(() => {
            if (index < text.length) {
                element.textContent += text.charAt(index);
                index++;
            } else {
                clearInterval(typeInterval);
                element.style.borderRight = 'none';
            }
        }, 30);
    }

    showLoading(message = '处理中...') {
        const loadingText = this.loadingOverlay.querySelector('.loading-text');
        loadingText.textContent = message;
        this.loadingOverlay.classList.add('active');
    }

    hideLoading() {
        this.loadingOverlay.classList.remove('active');
    }

    showError(message) {
        this.addMessage(`❌ ${message}`, 'bot');
        this.addErrorGlow();
    }

    addErrorGlow() {
        document.body.style.animation = 'errorFlash 0.5s ease-in-out';
        setTimeout(() => {
            document.body.style.animation = '';
        }, 500);
    }

    playMessageSound() {
        // 创建消息音效（可选）
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        } catch (error) {
            // 音效播放失败时静默处理
            console.log('Audio context not available');
        }
    }

    scrollToBottom() {
        setTimeout(() => {
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }, 100);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 添加错误闪烁动画的CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes errorFlash {
        0%, 100% { background-color: var(--bg-dark); }
        50% { background-color: rgba(255, 0, 111, 0.1); }
    }
`;
document.head.appendChild(style);

// 页面加载完成后初始化聊天机器人
document.addEventListener('DOMContentLoaded', () => {
    new CyberChatBot();
    
    // 添加一些启动特效
    setTimeout(() => {
        const logo = document.querySelector('.logo-text');
        if (logo) {
            logo.style.animation = 'logoGlow 2s ease-in-out infinite alternate, logoScale 0.5s ease-out';
        }
    }, 500);
});

// 添加logo缩放动画
const logoStyle = document.createElement('style');
logoStyle.textContent = `
    @keyframes logoScale {
        0% { transform: scale(0.8); opacity: 0; }
        100% { transform: scale(1); opacity: 1; }
    }
`;
document.head.appendChild(logoStyle);

// 阻止页面刷新时的确认对话框
window.addEventListener('beforeunload', (e) => {
    // 如果有正在进行的请求，显示确认对话框
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay && loadingOverlay.classList.contains('active')) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// 键盘快捷键
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + / 聚焦到输入框
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        document.getElementById('textInput').focus();
    }
    
    // Escape 键清空输入框
    if (e.key === 'Escape') {
        document.getElementById('textInput').value = '';
        document.getElementById('textInput').blur();
    }
});