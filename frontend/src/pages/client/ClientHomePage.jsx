import DashboardLayout from '../../components/DashboardLayout.jsx';

const sections = [
  { title: 'Мои автомобили', description: 'Закреплённые автомобили и добавление нового', to: '/client/cars' },
  { title: 'Запись на визит', description: 'Выбор автомобиля, времени и описание жалоб', to: '/client/book' },
  { title: 'Статус ремонта', description: 'Текущие наряды и согласование сметы', to: '/client/orders' },
];

export default function ClientHomePage(props) {
  return <DashboardLayout {...props} title="Личный кабинет" sections={sections} />;
}
