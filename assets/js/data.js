window.GOMAX_DATA = {
  months: ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"],
  gmv: [5.2,5.6,6.0,6.8,7.1,7.6,8.1,8.9,9.7,10.6,11.3,12.8],
  activeShops: [132,142,155,168,178,190,202,214,228,242,259,286],
  newShops: [18,21,24,27,25,29,31,34,35,38,32,42],
  industries: [
    {name:"Mỹ phẩm", value:40, shops:114, color:"#6478ff"},
    {name:"Đồ ăn", value:30, shops:86, color:"#4eb982"},
    {name:"Thời trang", value:18, shops:52, color:"#9a6ee8"},
    {name:"Gia dụng", value:12, shops:34, color:"#f3a35e"}
  ],
  employees: [
    {id:1,name:"Nguyễn Minh",team:"Team A",newShops:12,active:38,gmv:2.15,kpi:108,retention:94,role:"Senior Partner Executive",initials:"NM"},
    {id:2,name:"Trần Hoàng",team:"Team A",newShops:9,active:32,gmv:1.78,kpi:96,retention:91,role:"Partner Executive",initials:"TH"},
    {id:3,name:"Lê Phương",team:"Team B",newShops:8,active:28,gmv:1.46,kpi:82,retention:88,role:"Partner Executive",initials:"LP"},
    {id:4,name:"Phạm Linh",team:"Team B",newShops:6,active:24,gmv:1.12,kpi:68,retention:81,role:"Partner Executive",initials:"PL"},
    {id:5,name:"Đào Tuấn",team:"Team C",newShops:7,active:22,gmv:.98,kpi:58,retention:76,role:"Junior Partner Executive",initials:"DT"},
    {id:6,name:"Mai Anh",team:"Team C",newShops:5,active:19,gmv:.84,kpi:63,retention:79,role:"Junior Partner Executive",initials:"MA"},
    {id:7,name:"Vũ Khánh",team:"Team A",newShops:10,active:30,gmv:1.63,kpi:91,retention:90,role:"Partner Executive",initials:"VK"},
    {id:8,name:"Hoàng Nam",team:"Team B",newShops:7,active:25,gmv:1.21,kpi:73,retention:83,role:"Partner Executive",initials:"HN"}
  ],
  teams: [
    {name:"Team A",kpi:92,gmv:5.2,newShops:18,active:100,retention:92,color:"#6478ff"},
    {name:"Team B",kpi:78,gmv:4.1,newShops:14,active:96,retention:85,color:"#4eb982"},
    {name:"Team C",kpi:65,gmv:3.5,newShops:10,active:90,retention:78,color:"#9a6ee8"}
  ],
  shops: [
    {id:"VN01-20391",name:"Purité Official",industry:"Mỹ phẩm",owner:"Nguyễn Minh",team:"Team A",added:"03/08/2026",gmv:426000000,status:"Đang hoạt động",growth:18.4,auth:"Đầy đủ"},
    {id:"VN01-20392",name:"Minh Châu Food",industry:"Đồ ăn",owner:"Trần Hoàng",team:"Team A",added:"02/08/2026",gmv:318000000,status:"Đang hoạt động",growth:12.8,auth:"Đầy đủ"},
    {id:"VN01-20393",name:"HG Fashion",industry:"Thời trang",owner:"Lê Phương",team:"Team B",added:"01/08/2026",gmv:264000000,status:"Đang hoạt động",growth:21.7,auth:"Đầy đủ"},
    {id:"VN01-20394",name:"Toha Homewear",industry:"Gia dụng",owner:"Phạm Linh",team:"Team B",added:"30/07/2026",gmv:221000000,status:"Đang hoạt động",growth:9.3,auth:"Thiếu Finance"},
    {id:"VN01-20395",name:"Dr.Wet Vietnam",industry:"Mỹ phẩm",owner:"Đào Tuấn",team:"Team C",added:"29/07/2026",gmv:185000000,status:"Cần chú ý",growth:-4.8,auth:"Đầy đủ"},
    {id:"VN01-20396",name:"Coolix Sport",industry:"Thời trang",owner:"Mai Anh",team:"Team C",added:"28/07/2026",gmv:172000000,status:"Đang hoạt động",growth:6.2,auth:"Đầy đủ"},
    {id:"VN01-20397",name:"HN Men Store",industry:"Thời trang",owner:"Vũ Khánh",team:"Team A",added:"26/07/2026",gmv:158000000,status:"Đang hoạt động",growth:7.9,auth:"Đầy đủ"},
    {id:"VN01-20398",name:"Gia Dụng Tiện Ích",industry:"Gia dụng",owner:"Hoàng Nam",team:"Team B",added:"25/07/2026",gmv:146000000,status:"Cần chú ý",growth:-2.1,auth:"Thiếu Analytics"},
    {id:"VN01-20399",name:"LORSIA Beauty",industry:"Mỹ phẩm",owner:"Nguyễn Minh",team:"Team A",added:"24/07/2026",gmv:139000000,status:"Đang hoạt động",growth:14.2,auth:"Đầy đủ"},
    {id:"VN01-20400",name:"YVY Skincare",industry:"Mỹ phẩm",owner:"Trần Hoàng",team:"Team A",added:"22/07/2026",gmv:128000000,status:"Đang hoạt động",growth:19.6,auth:"Đầy đủ"},
    {id:"VN01-20401",name:"Natural Kitchen",industry:"Đồ ăn",owner:"Lê Phương",team:"Team B",added:"20/07/2026",gmv:114000000,status:"Đang hoạt động",growth:4.5,auth:"Đầy đủ"},
    {id:"VN01-20402",name:"HomeCare Plus",industry:"Gia dụng",owner:"Phạm Linh",team:"Team B",added:"18/07/2026",gmv:103000000,status:"Nguy cơ rời",growth:-8.7,auth:"Sắp hết hạn"}
  ],
  policies: [
    {id:"POL-2608-01",title:"Target Active Shop tháng 8/2026",category:"Target nền tảng",status:"Đang áp dụng",effective:"01/08/2026 – 31/08/2026",summary:"Đánh giá số shop active, tăng trưởng shop mới và tỷ lệ duy trì của Partner trong kỳ.",targets:["Active shop cuối kỳ: 320","Shop mới đủ điều kiện: tối thiểu 55","Retention 30 ngày: từ 88%"],owner:"TikTok Shop Partner Team"},
    {id:"POL-2608-02",title:"Cơ chế ghi nhận GMV hợp lệ",category:"GMV & doanh thu",status:"Đang áp dụng",effective:"Từ 01/08/2026",summary:"Quy định cách ghi nhận GMV, loại trừ đơn hủy, hoàn và các đơn không đủ điều kiện.",targets:["Loại đơn hủy trước xác nhận","Điều chỉnh theo return/refund","Đối soát Finance cuối kỳ"],owner:"TikTok Shop"},
    {id:"POL-2608-03",title:"Điều kiện duy trì quyền dữ liệu shop",category:"Authorization",status:"Cần rà soát",effective:"Rà soát hàng tuần",summary:"Shop cần duy trì authorization cần thiết để Partner có thể đồng bộ Orders, Analytics và Finance.",targets:["Seller authorization hợp lệ","Không để token hết hạn","Theo dõi scope bị thu hồi"],owner:"GoMax Data Team"},
    {id:"POL-2607-04",title:"Affiliate API legacy sunset",category:"API & kỹ thuật",status:"Sắp có hiệu lực",effective:"12/10/2026",summary:"Các phiên bản Affiliate API cũ cần được nâng cấp và kiểm thử trước ngày ngừng hỗ trợ.",targets:["Kiểm tra endpoint cũ","Nâng version API","Regression test dữ liệu"],owner:"TikTok Shop Open API"},
    {id:"POL-2608-05",title:"Barem chất lượng shop nội bộ",category:"Nội bộ GoMax",status:"Bản nháp",effective:"Dự kiến Q4/2026",summary:"Bộ tiêu chuẩn nội bộ để phân loại shop mới, shop chất lượng và shop có nguy cơ rời.",targets:["GMV tối thiểu theo ngành","Active tối thiểu 30 ngày","Authorization đạt 100%"],owner:"BOD GoMax"}
  ],
  rawSources: [
    {name:"Seller / Active Shops",source:"TikTok Partner API",rows:"286 shop",sync:"14:05 hôm nay",status:"Ổn định",quality:99},
    {name:"Orders & Order Status",source:"Webhook + Order API",rows:"18.420 bản ghi",sync:"14:10 hôm nay",status:"Realtime",quality:98},
    {name:"Shop Analytics",source:"Analytics API",rows:"8.580 bản ghi",sync:"13:45 hôm nay",status:"Ổn định",quality:96},
    {name:"Finance Transactions",source:"Finance API",rows:"4.226 bản ghi",sync:"12:30 hôm nay",status:"Cần đối soát",quality:92},
    {name:"CRM nhân sự",source:"GoMax Internal",rows:"14 nhân sự",sync:"13:20 hôm nay",status:"Ổn định",quality:100},
    {name:"TikTok Policies",source:"Upload / Manual",rows:"38 tài liệu",sync:"04/08/2026",status:"Cần rà soát",quality:89}
  ]
};
