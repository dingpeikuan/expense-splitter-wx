Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页",
        iconPath: "/images/home.png",
        selectedIconPath: "/images/home-active.png"
      },
      {
        pagePath: "/pages/history/history",
        text: "历史记录",
        iconPath: "/images/history.png",
        selectedIconPath: "/images/history-active.png"
      }
    ]
  },

  lifetimes: {
    attached: function() {
      // 获取当前页面路径
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      const currentPath = '/' + currentPage.route;
      
      // 设置选中的tab
      const selectedIndex = this.data.list.findIndex(function(item) { return item.pagePath === currentPath; });
      if (selectedIndex !== -1) {
        this.setData({
          selected: selectedIndex
        });
      }
    }
  },

  methods: {
    switchTab: function(e) {
      const data = e.currentTarget.dataset;
      const url = data.path;
      
      // 添加tab切换动画
      this.setData({
        selected: data.index
      });
      
      // 使用wx.switchTab进行页面切换
      wx.switchTab({
        url: url
      });
    }
  }
})