domo.get('/data/v2/TransactionsABCReports?limit=100')
    .then(function(TransactionsABCReports){
      console.log("TransactionsABCReports", TransactionsABCReports);
    });

