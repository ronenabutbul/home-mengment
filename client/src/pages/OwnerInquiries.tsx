import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Typography, Spin, Card, Tag, Modal, Button, Space, Form, Input, Select, message, Tabs, Badge } from 'antd';
import { ownerInquiryStore } from '../stores/OwnerInquiries/owner-inquiry.store';
import { inquiryMessageStore } from '../stores/InquiryMessages/inquiry-message.store';
import { userStore } from '../stores/Users/user.store';
import { Layout } from '../components/Layout';
import { InquiryThread } from '../components/InquiryThread';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { InquiryStatus } from '../stores/OwnerInquiries/owner-inquiry.interface';

const { Title, Text } = Typography;
const { TextArea } = Input;

const PageContainer = styled(Card)`
  background: ${props => props.theme.colors.surface};
  border-radius: 15px;
`;

const ContentBox = styled.div`
  margin-top: 8px;
  padding: 12px;
  background: ${props => props.theme.mode === 'dark' ? '#2d2d2d' : '#f5f5f5'};
  border-radius: 4px;
  color: ${props => props.theme.colors.text};
`;

const ResponseBox = styled.div`
  margin-top: 8px;
  padding: 12px;
  background: ${props => props.theme.mode === 'dark' ? '#1a3a5a' : '#e6f7ff'};
  border-radius: 4px;
  color: ${props => props.theme.colors.text};
`;

export const OwnerInquiries = observer(() => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [selectedInquiry, setSelectedInquiry] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    const loadData = async () => {
      if (userStore.currentUser?.committeeId) {
        await Promise.all([
          ownerInquiryStore.loadAllInquiries(),
          inquiryMessageStore.loadUnreadCount(false)
        ]);
      } else if (userStore.currentUser && !userStore.currentUser.committeeId) {
        await userStore.fetchCurrentUser();
        if (userStore.currentUser?.committeeId) {
          await Promise.all([
            ownerInquiryStore.loadAllInquiries(),
            inquiryMessageStore.loadUnreadCount(false)
          ]);
        }
      }
    };
    
    loadData();
    
    // Poll for unread count every 10 seconds for better responsiveness
    const interval = setInterval(() => {
      if (userStore.currentUser?.committeeId) {
        Promise.all([
          inquiryMessageStore.loadUnreadCount(false),
          inquiryMessageStore.loadNewInquiriesCount()
        ]).catch(() => {
          // Silently fail
        });
      }
    }, 10000);
    
    return () => clearInterval(interval);
  }, [userStore.currentUser?.committeeId]);

  const handleViewDetails = async (id: string) => {
    try {
      await ownerInquiryStore.loadInquiry(id);
      // Mark inquiry as viewed by committee
      await ownerInquiryStore.markAsViewed(id);
      // Reload new inquiries count after marking as viewed
      await inquiryMessageStore.loadNewInquiriesCount();
      setSelectedInquiry(id);
      const inquiry = ownerInquiryStore.currentInquiry;
      if (inquiry) {
        form.setFieldsValue({
          status: inquiry.status,
          response: inquiry.response || '',
        });
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'שגיאה בטעינת הפנייה');
    }
  };

  const handleUpdate = async (values: any) => {
    if (!selectedInquiry) return;
    
    try {
      await ownerInquiryStore.updateInquiry(selectedInquiry, {
        status: values.status,
        response: values.response,
      });
      message.success(t('inquiries.updated', 'הפנייה עודכנה בהצלחה'));
      setSelectedInquiry(null);
      form.resetFields();
      await ownerInquiryStore.loadAllInquiries();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'שגיאה בעדכון הפנייה');
    }
  };

  const getStatusColor = (status: InquiryStatus) => {
    switch (status) {
      case InquiryStatus.Open:
        return 'blue';
      case InquiryStatus.InProgress:
        return 'orange';
      case InquiryStatus.Closed:
        return 'green';
      default:
        return 'default';
    }
  };

  const filteredInquiries = statusFilter === 'all' 
    ? ownerInquiryStore.inquiries 
    : ownerInquiryStore.inquiries.filter(i => i.status === statusFilter);

  const columns = [
    {
      title: t('inquiries.ownerName', 'שם הפונה'),
      key: 'ownerName',
      render: (_: any, record: any) => record.owner?.name || '-',
    },
    {
      title: t('inquiries.apartment', 'דירה'),
      key: 'apartment',
      render: (_: any, record: any) => 
        `דירה ${record.apartment?.number || ''}`,
    },
    {
      title: t('inquiries.building', 'בניין'),
      key: 'building',
      render: (_: any, record: any) => record.building?.name || '-',
    },
    {
      title: t('inquiries.subject', 'נושא'),
      key: 'subject',
      render: (_: any, record: any) => record.displaySubject,
    },
    {
      title: t('inquiries.date', 'תאריך'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: Date) => new Date(date).toLocaleDateString('he-IL', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      sorter: (a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      defaultSortOrder: 'descend' as const,
    },
    {
      title: t('inquiries.status', 'סטטוס'),
      dataIndex: 'status',
      key: 'status',
      render: (status: InquiryStatus) => (
        <Tag color={getStatusColor(status)}>
          {status === InquiryStatus.Open ? 'פתוח' : 
           status === InquiryStatus.InProgress ? 'בטיפול' : 'סגור'}
        </Tag>
      ),
    },
    {
      title: t('common.actions', 'פעולות'),
      key: 'actions',
      render: (_: any, record: any) => (
        <Button type="link" onClick={() => handleViewDetails(record.id)}>
          {t('inquiries.viewDetails', 'צפה בפרטים')}
        </Button>
      ),
    },
  ];

  if (!userStore.currentUser) {
    return (
      <Layout>
        <PageContainer>
          <Title level={2}>{t('inquiries.ownerInquiries', 'פניות דיירים')}</Title>
        </PageContainer>
      </Layout>
    );
  }

  const inquiry = selectedInquiry ? ownerInquiryStore.currentInquiry : null;

  return (
    <Layout>
      <PageContainer>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <Title level={2} style={{ margin: 0 }}>{t('inquiries.ownerInquiries', 'פניות דיירים')}</Title>
          {inquiryMessageStore.unreadCount > 0 && (
            <Badge count={inquiryMessageStore.unreadCount} showZero={false}>
              <span></span>
            </Badge>
          )}
        </div>

        <div style={{ marginBottom: 16 }}>
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 200 }}
          >
            <Select.Option value="all">{t('inquiries.allStatuses', 'כל הסטטוסים')}</Select.Option>
            <Select.Option value={InquiryStatus.Open}>{t('inquiries.open', 'פתוח')}</Select.Option>
            <Select.Option value={InquiryStatus.InProgress}>{t('inquiries.inProgress', 'בטיפול')}</Select.Option>
            <Select.Option value={InquiryStatus.Closed}>{t('inquiries.closed', 'סגור')}</Select.Option>
          </Select>
        </div>

        {ownerInquiryStore.isLoading ? (
          <Spin />
        ) : filteredInquiries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>{t('inquiries.noInquiries', 'אין פניות')}</p>
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={filteredInquiries}
            rowKey="id"
            pagination={{ pageSize: 20 }}
            scroll={{ x: 'max-content' }}
            onRow={(record) => ({
              onClick: () => handleViewDetails(record.id),
              style: { cursor: 'pointer' }
            })}
          />
        )}

        <Modal
          title={t('inquiries.inquiryDetails', 'פרטי הפנייה')}
          open={!!selectedInquiry}
          onCancel={async () => {
            setSelectedInquiry(null);
            form.resetFields();
            ownerInquiryStore.clearCurrentInquiry();
            // Reload new inquiries count and unread count after closing modal
            await Promise.all([
              inquiryMessageStore.loadNewInquiriesCount(),
              inquiryMessageStore.loadUnreadCount(false)
            ]).catch(() => {
              // Silently fail
            });
            // Don't delete messages - keep them cached for better UX
          }}
          footer={null}
          width={900}
        >
          {inquiry && (
            <Tabs
              defaultActiveKey="details"
              items={[
                {
                  key: 'details',
                  label: t('inquiries.details', 'פרטים'),
                  children: (
                    <Space direction="vertical" size="large" style={{ width: '100%' }}>
                      <div>
                        <Text strong>{t('inquiries.ownerName', 'שם הפונה')}: </Text>
                        <Text>{inquiry.owner?.name || '-'}</Text>
                        {inquiry.owner?.email && (
                          <>
                            <br />
                            <Text strong>{t('inquiries.email', 'אימייל')}: </Text>
                            <Text>{inquiry.owner.email}</Text>
                          </>
                        )}
                        {inquiry.owner?.phone && (
                          <>
                            <br />
                            <Text strong>{t('inquiries.phone', 'טלפון')}: </Text>
                            <Text>{inquiry.owner.phone}</Text>
                          </>
                        )}
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.subject', 'נושא')}: </Text>
                        <Text>{inquiry.displaySubject}</Text>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.apartment', 'דירה')}: </Text>
                        <Text>דירה {inquiry.apartment?.number || ''}{inquiry.building?.name ? ` - ${inquiry.building.name}` : ''}</Text>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.date', 'תאריך')}: </Text>
                        <Text>{new Date(inquiry.createdAt).toLocaleDateString('he-IL', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</Text>
                      </div>
                      
                      <div>
                        <Text strong>{t('inquiries.content', 'תוכן הפנייה')}: </Text>
                        <ContentBox>
                          <Text>{inquiry.content}</Text>
                        </ContentBox>
                      </div>
                      
                      <Form
                        form={form}
                        layout="vertical"
                        onFinish={handleUpdate}
                      >
                        <Form.Item
                          name="status"
                          label={t('inquiries.status', 'סטטוס')}
                          rules={[{ required: true, message: t('inquiries.statusRequired', 'יש לבחור סטטוס') }]}
                        >
                          <Select>
                            <Select.Option value={InquiryStatus.Open}>{t('inquiries.open', 'פתוח')}</Select.Option>
                            <Select.Option value={InquiryStatus.InProgress}>{t('inquiries.inProgress', 'בטיפול')}</Select.Option>
                            <Select.Option value={InquiryStatus.Closed}>{t('inquiries.closed', 'סגור')}</Select.Option>
                          </Select>
                        </Form.Item>

                        <Form.Item
                          name="response"
                          label={t('inquiries.response', 'תגובה')}
                        >
                          <TextArea
                            rows={4}
                            placeholder={t('inquiries.enterResponse', 'הזן תגובה לדייר')}
                          />
                        </Form.Item>

                        <Form.Item>
                          <Button
                            type="primary"
                            htmlType="submit"
                            loading={ownerInquiryStore.isLoading}
                            block
                          >
                            {t('inquiries.update', 'עדכן פנייה')}
                          </Button>
                        </Form.Item>
                      </Form>
                    </Space>
                  )
                },
                {
                  key: 'messages',
                  label: t('inquiries.messages', 'התכתבות'),
                  children: selectedInquiry ? <InquiryThread key={inquiry.id} inquiryId={inquiry.id} isOwner={false} /> : null
                }
              ]}
            />
          )}
        </Modal>
      </PageContainer>
    </Layout>
  );
});

