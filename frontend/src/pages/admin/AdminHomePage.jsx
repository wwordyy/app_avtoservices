import DashboardLayout from '../../components/DashboardLayout.jsx';

const sections = [
  { title: 'Заказ-наряды', description: 'Список нарядов и карточка наряда', to: '/admin/orders' },
  { title: 'Оплата', description: 'Наряды в статусе «готов», без оплаты', to: '/admin/payments' },
  { title: 'Клиенты', description: 'Список клиентов и карточка клиента', to: '/admin/clients' },
  { title: 'Автомобили', description: 'Список автомобилей и карточка автомобиля', to: '/admin/cars' },
  { title: 'Справочники', description: 'Услуги, категории работ, посты', to: '/admin/directories' },
];

export default function AdminHomePage(props) {
  return <DashboardLayout {...props} title="Администратор" sections={sections} />;
}
