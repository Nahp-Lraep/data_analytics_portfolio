domo.get('/data/v2/WarehouseWorkDEV?limit=100')
    .then(function(WarehouseWorkDEV){
      console.log("WarehouseWorkDEV", WarehouseWorkDEV);
    });

domo.get('/data/v2/purchaseorders?limit=100')
    .then(function(purchaseorders){
      console.log("purchaseorders", purchaseorders);
    });

domo.get('/data/v2/InventoryAdjustments?limit=100')
    .then(function(InventoryAdjustments){
      console.log("InventoryAdjustments", InventoryAdjustments);
    });

domo.get('/data/v2/SalesOrders?limit=100')
    .then(function(SalesOrders){
      console.log("SalesOrders", SalesOrders);
    });
