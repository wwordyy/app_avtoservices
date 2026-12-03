import DashboardLayout from '../../components/DashboardLayout.jsx';

const sections = [
  { title: 'Запчасти', description: 'Остаток, резерв и минимум на складе', to: '/storekeeper/parts' },
  { title: 'Поставщики', description: 'Добавить и изменить поставщика', to: '/storekeeper/suppliers' },
  { title: 'Нехватка', description: 'Ниже минимума и позиции под заказ', to: '/storekeeper/shortage' },
  { title: 'Заказы поставщикам', description: 'Заказать и принять приход', to: '/storekeeper/purchases' },
];

export default function StorekeeperHomePage(props) {
  return <DashboardLayout {...props} title="Кладовщик" sections={sections} />;
}
