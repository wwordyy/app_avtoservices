import DashboardLayout from '../../components/DashboardLayout.jsx';

const sections = [
  { title: 'Мои заказ-наряды', description: 'Назначенные наряды, доп. работы и готовность', to: '/mechanic/orders' },
];

export default function MechanicHomePage(props) {
  return <DashboardLayout {...props} title="Механик" sections={sections} />;
}
