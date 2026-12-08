<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import moment from 'moment'
import { Plus, Edit, Trash2, ShoppingBag } from 'lucide-vue-next'
import { api } from '../api'
import ExportBar from '../components/ExportBar.vue'

use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer])

const orders = ref([])
const total = ref(0)
const stats = ref({ total: 0, paid: 0, pending: 0, cancelled: 0, amount: 0 })
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const filters = reactive({ orderNo: '', type: '', status: '' })
const dialogVisible = ref(false)
const editing = ref(false)
const form = reactive({ id: null, targetId: 0, type: 'paid', amount: 0, status: 'pending', remark: '' })

const typeLabel = { paid: '付费视频', coina: '创作者充电', vip: '大会员影视' }
const statusLabel = { pending: '待支付', paid: '已支付', cancelled: '已取消' }

const chartOption = computed(() => ({
  tooltip: { trigger: 'item' },
  legend: { bottom: 0 },
  color: ['#FB7299', '#00AEEC', '#FFB300'],
  series: [{
    type: 'pie', radius: ['48%', '70%'], center: ['50%', '43%'],
    data: [
      { value: stats.value.paid, name: '已支付' },
      { value: stats.value.pending, name: '待支付' },
      { value: stats.value.cancelled, name: '已取消' }
    ],
    label: { formatter: '{b}: {c}' }
  }]
}))

async function load() {
  loading.value = true
  try {
    const data = await api.orders.list({ page: page.value, pageSize: pageSize.value, ...filters })
    orders.value = data?.list || []
    total.value = data?.total || 0
    stats.value = await api.orders.stats()
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = false
  Object.assign(form, { id: null, targetId: 0, type: 'paid', amount: 0, status: 'pending', remark: '' })
  dialogVisible.value = true
}

function openEdit(row) {
  editing.value = true
  Object.assign(form, {
    id: row.id, targetId: row.target_id, type: row.type,
    amount: Number(row.amount), status: row.status, remark: row.remark
  })
  dialogVisible.value = true
}

async function submit() {
  if (editing.value) {
    await api.orders.update(form.id, form)
    ElMessage.success('订单已更新')
  } else {
    await api.orders.create(form)
    ElMessage.success('订单已创建')
  }
  dialogVisible.value = false
  load()
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除订单 ${row.order_no} 吗？`, '提示', { type: 'warning' })
  await api.orders.remove(row.id)
  ElMessage.success('订单已删除')
  load()
}

const formatTime = (value) => moment(value).format('YYYY-MM-DD HH:mm')

onMounted(load)
</script>

<template>
  <section class="max-w-[1280px] mx-auto px-5 py-10">
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h1 class="text-3xl font-black flex items-center gap-3"><ShoppingBag :size="28" class="text-giri-pink" />订单管理</h1>
        <p class="giri-muted mt-1">付费视频、创作者充电与大会员影视订单的统一管理</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <ExportBar />
        <button type="button" class="giri-btn-primary" @click="openCreate"><Plus :size="17" />新增订单</button>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="giri-card p-5">
        <p class="giri-muted">订单总数</p><p class="text-3xl font-black mt-2">{{ stats.total }}</p>
      </div>
      <div class="giri-card p-5">
        <p class="giri-muted">已支付</p><p class="text-3xl font-black mt-2 text-green-600">{{ stats.paid }}</p>
      </div>
      <div class="giri-card p-5">
        <p class="giri-muted">待支付</p><p class="text-3xl font-black mt-2 text-amber-500">{{ stats.pending }}</p>
      </div>
      <div class="giri-card p-5 flex items-center justify-between">
        <div><p class="giri-muted">累计金额</p><p class="text-3xl font-black mt-2 text-giri-pink">¥{{ stats.amount.toFixed(2) }}</p></div>
        <VChart :option="chartOption" class="w-24 h-24" autoresize />
      </div>
    </div>

    <div class="giri-card p-5">
      <div class="flex flex-wrap gap-3 mb-5">
        <el-input v-model="filters.orderNo" placeholder="搜索订单号" clearable class="!w-56" />
        <el-select v-model="filters.type" placeholder="订单类型" clearable class="!w-40">
          <el-option label="付费视频" value="paid" /><el-option label="创作者充电" value="coina" /><el-option label="大会员影视" value="vip" />
        </el-select>
        <el-select v-model="filters.status" placeholder="订单状态" clearable class="!w-36">
          <el-option label="待支付" value="pending" /><el-option label="已支付" value="paid" /><el-option label="已取消" value="cancelled" />
        </el-select>
        <el-button type="primary" class="!bg-giri-pink !border-giri-pink" @click="load">筛选</el-button>
      </div>

      <el-table :data="orders" v-loading="loading" stripe size="large">
        <el-table-column prop="order_no" label="订单号" width="210" />
        <el-table-column label="类型" width="130">
          <template #default="{ row }">{{ typeLabel[row.type] || row.type }}</template>
        </el-table-column>
        <el-table-column label="金额" width="110">
          <template #default="{ row }">¥{{ Number(row.amount).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 'paid' ? 'success' : row.status === 'cancelled' ? 'info' : 'warning'">{{ statusLabel[row.status] || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" show-overflow-tooltip />
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="Edit" @click="openEdit(row)" />
            <el-button link type="danger" :icon="Trash2" @click="remove(row)" />
          </template>
        </el-table-column>
      </el-table>

      <div class="flex justify-end mt-5">
        <el-pagination background layout="prev, pager, next" :total="total" v-model:current-page="page" :page-size="pageSize" @current-change="load" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑订单' : '新增订单'" width="500px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="目标 ID"><el-input-number v-model="form.targetId" :min="0" /></el-form-item>
        <el-form-item label="订单类型">
          <el-select v-model="form.type">
            <el-option label="付费视频" value="paid" /><el-option label="创作者充电" value="coina" /><el-option label="大会员影视" value="vip" />
          </el-select>
        </el-form-item>
        <el-form-item label="金额"><el-input-number v-model="form.amount" :min="0" :precision="2" /></el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="form.status">
            <el-option label="待支付" value="pending" /><el-option label="已支付" value="paid" /><el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" class="!bg-giri-pink !border-giri-pink" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
