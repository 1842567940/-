/* ============================================================
   杨博 · 2027 新年之约 —— 可改配置
   改完保存并刷新页面即可，不需要构建工具。
   ============================================================ */
window.INVITATION_CONFIG = {
  host: "杨博",
  brandSub: "2027 新年之约",
  eventDate: "2027 年 1 月 1 日",

  film: {
    src: "d049d48acb604ff2c1b6b208731ce148_raw.mp4",
    poster: "assets/generated/cover.jpg"
  },

  wallpaper: {
    title: "0",
    shareText: "你的好友给你分享了壁纸《0》，快来使用看看吧",
    url: "https://qianqian.163.com/wallpaper-detail/6b31f7633d89cafb3080ad8c",
    image: "assets/wallpaper-0-official.jpg"
  },

  letter: {
    heading: "杨博给你的一封信",
    signName: "杨博 敬邀",
    signDate: "二〇二六年冬",
    salutation: "亲爱的朋友：",
    paragraphs: [
      "展信安。提笔的时候，窗外最后一月的风正穿过街巷，灯一盏一盏亮起来。又到一年将尽，想说的话很多，落在纸上，却只剩一句：谢谢你，在过去的日子里与我同行。",
      "这一年，我们都在各自的生活里奔波。有过如愿以偿的时刻，也有过咬牙坚持的深夜。那些没能好好说出口的感谢与挂念，我想借着新年的由头，认真讲给你听。",
      "我把壁纸《0》分享给你。零，是一切的起点，也是把旧事轻轻归零的勇气。愿你在每一个疲惫的夜晚，都能从这一方小小的屏幕里，看见一点安静的光。",
      "2027 年 1 月 1 日，我想请你一起迎接新年的第一束光。不谈工作，不谈成绩，只聊聊近况，吃一顿热饭，然后并肩走进新的一年。具体的时间与地点，我会在收到回执后单独告诉你。",
      "我知道，成年后的相聚越来越不容易。有人隔着山海，有人被日程推着向前。所以这一场约，我不想把它办成客套的应酬，只想给彼此一个理由，在一年最初的日子里，好好见一面。",
      "如果你愿意来，请在信末留下姓名、联系电话和一句祝福。收到回执，我会亲自与你确认。若那天实在抽不开身，也请把祝福留下——我会把它带到现场，念给在场的朋友听。",
      "新的一年，愿你仍有奔赴山海的勇气，也有停下来歇一歇的从容。愿你所念皆如愿，所行皆坦途，愿你被岁月温柔以待。",
      "纸短情长，写不尽这一年的谢意。剩下的，我们见面慢慢说。",
      "元旦见。"
    ]
  },

  rsvp: {
    /* 留空 = 本地模式：回执只保存在当前浏览器。
       部署到支持 PHP 的云服务器后，把这里改成 "api.php"，即可跨设备共享回执与统计。 */
    apiUrl: "",
    requestTimeoutMs: 10000,

    sampleEntries: [
      {
        id: "sample-lin",
        name: "林知夏",
        attending: "yes",
        blessing: "愿新的一年，日子滚烫，眼里有光。",
        createdAt: "2026-12-28T10:20:00+08:00",
        updatedAt: "2026-12-28T10:20:00+08:00",
        sample: true
      },
      {
        id: "sample-zhou",
        name: "周予安",
        attending: "yes",
        blessing: "旧岁千般皆如意，新年万事定称心。",
        createdAt: "2026-12-28T11:05:00+08:00",
        updatedAt: "2026-12-28T11:05:00+08:00",
        sample: true
      },
      {
        id: "sample-chen",
        name: "陈一诺",
        attending: "no",
        blessing: "元旦那天在外地，遥祝新年顺遂，我们春天见。",
        createdAt: "2026-12-28T12:40:00+08:00",
        updatedAt: "2026-12-28T12:40:00+08:00",
        sample: true
      },
      {
        id: "sample-su",
        name: "苏晚晴",
        attending: "yes",
        blessing: "把 2026 的遗憾留在身后，2027 一起去看更大的世界。",
        createdAt: "2026-12-28T15:10:00+08:00",
        updatedAt: "2026-12-28T15:10:00+08:00",
        sample: true
      },
      {
        id: "sample-shen",
        name: "沈嘉木",
        attending: "yes",
        blessing: "新年的第一束光，想和你们一起看。",
        createdAt: "2026-12-29T09:30:00+08:00",
        updatedAt: "2026-12-29T09:30:00+08:00",
        sample: true
      },
      {
        id: "sample-xu",
        name: "许星遥",
        attending: "no",
        blessing: "愿你我都好，岁岁常相见。",
        createdAt: "2026-12-29T14:05:00+08:00",
        updatedAt: "2026-12-29T14:05:00+08:00",
        sample: true
      }
    ]
  }
};
