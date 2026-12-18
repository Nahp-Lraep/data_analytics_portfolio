window.SURPLUS_REPORTS = [
  {
    id: 'potential-upcoming-deadstock',
    title: 'Potential Upcoming Dead Stock',
    icon: 'box',
    page: 'deadstock.html',
    datasets: ['surplusinvent'],
    summary: 'Upcoming deadstock dollars by business unit, down to each item.',
    points: [
      '**Active**, **Transition** and **Discontinue** upcoming deadstock dollars, with a total',
      'Drills from **business unit** to **program**, **item** and **item details**',
      'Item details: **upcoming reason**, **estimated surplus units and $**'
    ]
  },
  {
    id: 'surplus-sales-history',
    title: 'Surplus Sales History',
    icon: 'chart',
    page: 'history.html',
    datasets: ['DailySalesRecap', 'obsoletecloseoutrecap'],
    summary: 'Total ABC sales vs close out sales: year to date, by month and by year.',
    points: [
      '**Sales**, **margin** and **close out** dollars and percents, with **Var to Margin %**',
      'Three tables: **Year to Date**, **by Month** and **Historical**, each down to **item**',
      'Filter by **business unit**, **program** and **brand**; jump bar to each table'
    ]
  },
  {
    id: 'hodge-podge-recap',
    title: 'Hodge Podge Recap',
    icon: 'tag',
    page: 'hodge.html',
    datasets: ['obsoleteinvent'],
    summary: 'Slow-selling, low-unit, low-dollar close out items at the main DC.',
    points: [
      '**Hodge podge total** at landed cost, with **items**, **units on hand** and **avg $ per item**',
      'Set the **inventory unit**, **sales unit** and **landed cost** thresholds',
      'Drills from **business unit** to **program** and **item**'
    ]
  },
  {
    id: 'surplus-tracker',
    title: 'Current Year Surplus Tracker',
    icon: 'users',
    page: 'tracker.html',
    datasets: ['surplus2026membertracking'],
    summary: 'This year\'s surplus invoiced and on open order, by business unit and by member.',
    points: [
      '**Invoice** and **open order** units and dollars, with **Total Surplus 2026 Dollars**',
      '**Surplus $ Tracker**: drills from **business unit** to **program** and **item**, with **margin $**',
      '**Member Surplus Details**: drills from **member** to **business unit**, **program** and **item**'
    ]
  }
];
