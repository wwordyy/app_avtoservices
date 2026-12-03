import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import SectionGrid from '../../components/SectionGrid.jsx';

const sections = [
  { title: 'Категории работ', description: 'Группы услуг прайс-листа', to: '/admin/categories' },
  { title: 'Услуги', description: 'Прайс работ: название, нормо-часы, цена', to: '/admin/services' },
  { title: 'Посты', description: 'Ремонтные посты и их занятость', to: '/admin/bays' },
];

export default function DirectoriesPage({ user, onLogout }) {
  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Справочники" backTo="/admin" backLabel="Главная" />
      <SectionGrid sections={sections} />
    </AppLayout>
  );
}
