package io.github.balaadithiyan.swipeclean

import android.app.Activity
import android.app.usage.*
import android.content.*
import android.content.pm.ApplicationInfo
import android.net.Uri
import android.os.*
import android.os.storage.StorageManager
import android.provider.DocumentsContract
import android.provider.Settings
import androidx.activity.result.ActivityResult
import com.getcapacitor.*
import com.getcapacitor.annotation.*
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import kotlin.concurrent.thread

@CapacitorPlugin(name="Clean")
class CleanPlugin: Plugin() {
    private val files = ConcurrentHashMap<String,JSObject>()
    private val apps = ConcurrentHashMap.newKeySet<String>()
    private fun work(call:PluginCall, action:()->JSObject) {
        thread { try { call.resolve(action()) } catch(e:Exception){call.reject("Access unavailable. Select the item again.",e)} }
    }
    @PluginMethod fun storage(call:PluginCall)=work(call){
        val disk=StatFs(Environment.getDataDirectory().path)
        val stats=context.getSystemService("storagestats")
        val total=if(Build.VERSION.SDK_INT>=26) runCatching {
            (stats as StorageStatsManager).getTotalBytes(StorageManager.UUID_DEFAULT)
        }.getOrDefault(disk.totalBytes) else disk.totalBytes
        JSObject().put("total",total).put("free",disk.availableBytes)
    }
    @PluginMethod fun usage(call:PluginCall){
        activity.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
        call.resolve()
    }
    @PluginMethod fun list(call:PluginCall)=work(call){
        val pm=context.packageManager
        val now=System.currentTimeMillis()
        val dates=runCatching {context.getSystemService(UsageStatsManager::class.java)
            .queryAndAggregateUsageStats(now-365L*86400000,now)}.getOrNull()
        val result=JSArray()
        val intent=Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        pm.queryIntentActivities(intent,0).map{it.activityInfo.applicationInfo}.distinctBy{it.packageName}.forEach { info ->
            val id=info.packageName
            if(id!=context.packageName && info.flags and ApplicationInfo.FLAG_SYSTEM==0){
                apps.add(id)
                val row=JSObject().put("id",id).put("app",true).put("name",info.loadLabel(pm).toString()).put("size",0)
                dates?.get(id)?.lastTimeUsed?.takeIf{it>0}?.let{row.put("days",(now-it)/86400000)}
                if(Build.VERSION.SDK_INT>=26) runCatching {
                    val stats=context.getSystemService(StorageStatsManager::class.java)
                        .queryStatsForPackage(info.storageUuid,id,android.os.Process.myUserHandle())
                    row.put("size",stats.appBytes+stats.dataBytes)
                }
                result.put(row)
            }
        }
        JSObject().put("items",result)
    }
    @PluginMethod fun uninstall(call:PluginCall){
        val id=call.getString("id") ?: return call.reject("Missing app")
        if(!apps.contains(id))return call.reject("Scan again")
        try {
            val intent=Intent(Intent.ACTION_DELETE,Uri.parse("package:"+id)).putExtra(Intent.EXTRA_RETURN_RESULT,true)
            startActivityForResult(call,intent,"removed")
        }catch(e:Exception){call.reject("Open Android Settings to uninstall this app.")}
    }
    @ActivityCallback private fun removed(call:PluginCall?,result:ActivityResult){
        call?.resolve(JSObject().put("ok",result.resultCode==Activity.RESULT_OK &&
            runCatching{context.packageManager.getApplicationInfo(call.getString("id")!!,0)}.isFailure))
    }
    @PluginMethod fun pick(call:PluginCall){
        val intent=Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true).putExtra(Intent.EXTRA_LOCAL_ONLY,true)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        startActivityForResult(call,intent,"picked")
    }
    @ActivityCallback private fun picked(call:PluginCall?,result:ActivityResult){
        if(call==null)return
        work(call){
            val data=result.data
            val clip=data?.clipData
            val uris=if(clip!=null)(0 until clip.itemCount).map{clip.getItemAt(it).uri} else listOfNotNull(data?.data)
            val rows=JSArray()
            for(uri in uris.distinct())runCatching{
                val row=read(uri)
                files[uri.toString()]=row
                rows.put(row)
            }
            JSObject().put("items",rows).put("skipped",uris.size-rows.length())
        }
    }
    private fun read(uri:Uri):JSObject{
        require(uri.authority in setOf("com.android.externalstorage.documents","com.android.providers.downloads.documents","com.android.providers.media.documents"))
        val resolver=context.contentResolver
        val mime=resolver.getType(uri) ?: error("unknown")
        require(!mime.startsWith("image/"))
        val name=resolver.query(uri,arrayOf("_display_name"),null,null,null)!!.use{
            require(it.moveToFirst());it.getString(0)
        }
        val digest=MessageDigest.getInstance("SHA-256")
        var size=0L
        val head=java.io.ByteArrayOutputStream()
        resolver.openInputStream(uri)!!.buffered().use{stream ->
            val buffer=ByteArray(65536)
            while(true){
                val count=stream.read(buffer)
                if(count<0)break
                head.write(buffer,0,minOf(512-head.size(),count))
                digest.update(buffer,0,count)
                size+=count
            }
        }
        return JSObject().put("id",uri.toString()).put("name",name).put("mime",mime)
            .put("head",android.util.Base64.encodeToString(head.toByteArray(),2))
            .put("size",size).put("hash",digest.digest().joinToString(""){"%02x".format(it)})
    }
    @PluginMethod fun deleteFile(call:PluginCall)=work(call){
        val id=call.getString("id")!!
        val old=files[id]!!
        val uri=Uri.parse(id)
        val current=read(uri)
        require(old.getString("hash")==call.getString("hash") && current.getString("hash")==old.getString("hash")
            && current.getString("name")==old.getString("name"))
        val keeper=call.getString("keeper")
        if(keeper!=null)require(keeper!=id && files.containsKey(keeper) && read(Uri.parse(keeper)).getString("hash")==current.getString("hash"))
        val ok=DocumentsContract.deleteDocument(context.contentResolver,uri)
        if(ok)files.remove(id)
        JSObject().put("ok",ok)
    }
}
