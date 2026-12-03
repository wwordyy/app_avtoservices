import DashboardLayout from '../../components/DashboardLayout.jsx';

const sections = [
  { title: 'Заказ-наряды', description: 'Запись на визит, список и карточка наряда', to: '/master/orders' },
  { title: 'Клиенты', description: 'Поиск по телефону, новый клиент', to: '/master/clients' },
  { title: 'Автомобили', description: 'Поиск по VIN и госномеру, новый автомобиль', to: '/master/cars' },
  { title: 'Посты', description: 'Загрузка постов', to: '/master/bays' },
];

export default function MasterHomePage(props) {
  return <DashboardLayout {...props} title="Мастер-приёмщик" sections={sections} />;
}
